import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import * as Linking from 'expo-linking';

import { pollOrderStatus, getOrderStatus, OrderNotFoundError, OrderPollTimeoutError } from '@/lib/api/bff/order';
import { createOrderSubmitter } from '../order-submitter';
import { setSavedOrderPaymentStarted } from '../saved-order';
import type { CreateOrderRequest, OrderPricing, OrderStatusResponse, PollUpdate } from '@/lib/api/bff/order';
import { BffError } from '@/lib/api/bff/client';
import { useStripePaymentSheet } from './use-stripe-payment-sheet';
import { formatPlanLabel } from '../esim-order';
import { addPendingOrder, removePendingOrder } from '@/features/orders/hooks/use-pending-orders';
import { DEVICE_ORDERS_KEY, PENDING_ORDERS_KEY } from '@/lib/query-keys';
import { ESIM_ID_KEY } from '@/lib/storage/keys';
import type { Esim } from '@/components/ui/esim-item';
import { logger } from '@/lib/logger';

export type CreateOrderVariables = {
  request: CreateOrderRequest;
  eSimItem: Esim;
};

// Fired once order creation succeeds, before any payment step.
export type CreateOrderOptions = {
  onOrderCreated?: (correlationId: string) => void | Promise<void>;
  onPollUpdate?: (update: PollUpdate) => void;
};

export type CreateOrderResult =
  | { kind: 'terminal'; order: OrderStatusResponse; correlationId: string; pricing?: OrderPricing }
  | {
      kind: 'awaiting_crypto_payment';
      correlationId: string;
      orderId: string;
      pricing?: OrderPricing;
      moonpayChargeId: string;
      moonpayPaymentPageUrl: string;
    }
  | {
      kind: 'awaiting_device_wallet_payment';
      correlationId: string;
      orderId: string;
      pricing?: OrderPricing;
      // The generated type (from the OpenAPI schema) models this as a single
      // {to, data} object, but the real response is an array of ordered calls
      // to submit as one user operation - the schema doesn't match the server.
      userOperations: { to: string; data: string }[];
      paymentSessionExpiresAt: string | null;
    };

/**
 * Thrown when order creation itself fails, or when polling after payment times out.
 * Carries whatever correlationId is known (the client-generated idempotency key,
 * else the BFF envelope's correlationId) so the caller can record the order as FAILED.
 * Also carries the originating BffError's code when there was one, so callers
 * can distinguish specific failures (e.g. the wallet-deployment order block)
 * without parsing message text.
 */
export class OrderCreationError extends Error {
  correlationId: string | null;
  code: string | null;
  constructor(message: string, correlationId: string | null, code: string | null = null) {
    super(message);
    this.name = 'OrderCreationError';
    this.correlationId = correlationId;
    this.code = code;
  }
}

// The user backed out of the Stripe sheet without submitting.
export class StripeCancelledError extends Error {
  constructor() {
    super('Payment cancelled');
    this.name = 'StripeCancelledError';
  }
}

// initPaymentSheet/confirmPaymentSheetPayment returned an error. Shown to the user, 
// but does not record the order as FAILED, the order may still resolve via webhook/poll.
export class StripeSheetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StripeSheetError';
  }
}

/**
 * Poll wrapper shared by both the FIAT and COUPON paths below. 
 * Normalizes whatever pollOrderStatus throws (OrderNotFoundError, the generic timeout, 
 * or a passthrough error) into an OrderCreationError carrying correlationId, 
 * so the caller's FAILED-recording logic doesn't need a special case per error type.
 */
async function pollToTerminal(
  correlationId: string,
  onUpdate?: (update: PollUpdate) => void,
): Promise<OrderStatusResponse> {
  return pollOrderStatus(correlationId, { onUpdate }).catch((err) => {
    // Checkout shows a timed-out order as still processing, not as a failure.
    if (err instanceof OrderPollTimeoutError) throw err;
    const message = err instanceof OrderNotFoundError ? 'Order not found' : 'Order confirmation timed out';
    throw new OrderCreationError(message, correlationId);
  });
}

// Pricing is immutable per order, so the status endpoint returns what create would have.
// It is display-only: a failed lookup must never fail the order.
async function resolvePricing(
  pricing: OrderPricing | undefined,
  correlationId: string,
): Promise<OrderPricing | undefined> {
  if (pricing) return pricing;
  try {
    return (await getOrderStatus(correlationId)).pricing;
  } catch (err) {
    logger.warn('ORDER_PRICING_LOOKUP_FAILED', { err });
    return undefined;
  }
}

export function useCreateOrder(options: CreateOrderOptions = {}) {
  const queryClient = useQueryClient();
  const { initPaymentSheet, presentPaymentSheet, confirmPaymentSheetPayment } =
    useStripePaymentSheet();
  // One submitter per checkout screen, so a retry there can reuse the last attempt's key.
  const [submit] = useState(createOrderSubmitter);

  return useMutation<CreateOrderResult, Error, CreateOrderVariables>({
    mutationFn: async ({ request, eSimItem }) => {
      const { data, correlationId } = await submit(request).catch((err) => {
        const bffErr = err as { correlationId?: string | null };
        throw new OrderCreationError(
          (err as Error)?.message ?? 'Order creation failed',
          bffErr?.correlationId ?? null,
          err instanceof BffError ? err.code : null,
        );
      });

      await options.onOrderCreated?.(correlationId);

      // Recorded once a payment may be under way, so a reference id exists even if
      // the order later gets stuck (payment timeout, a backend job hanging) and
      // never reaches the terminal order list on its own. A checkout left before
      // paying is not recorded: the next Pay tap continues or cancels that order.
      const trackPending = async () => {
        await addPendingOrder({
          correlationId,
          orderId: data.orderId,
          catalogueId: request.catalogueId,
          planLabel: formatPlanLabel(eSimItem),
          // The network list is long and the order card does not show it.
          plan: { ...eSimItem, countryWiseNetworkCoverages: undefined },
          isTopup: !request.isNewESim,
          paymentMethod: request.paymentMethod,
          createdAt: new Date().toISOString(),
        });
        queryClient.invalidateQueries({ queryKey: [PENDING_ORDERS_KEY] });
      };

      // FIAT — clientSecret present.
      if (data.clientSecret) {
        const { error: initError } = await initPaymentSheet({
          merchantDisplayName: 'Kokio',
          paymentIntentClientSecret: data.clientSecret,
          customFlow: true,
          applePay: { merchantCountryCode: 'SG' },
          googlePay: { merchantCountryCode: 'SG', testEnv: __DEV__ },
          style: 'alwaysDark',
          returnURL: Linking.createURL('stripe-redirect'),
        });
        if (initError) throw new StripeSheetError(initError.message);

        const { error: presentError } = await presentPaymentSheet();
        if (presentError) throw new StripeCancelledError();

        await setSavedOrderPaymentStarted(correlationId, true);
        await trackPending();
        const { error: confirmError } = await confirmPaymentSheetPayment();
        if (confirmError) throw new StripeSheetError(confirmError.message);

        const order = await pollToTerminal(correlationId, options.onPollUpdate);

        return { kind: 'terminal', order, correlationId, pricing: data.pricing ?? order.pricing };
      }

      /**
       * CRYPTO — moonpayPaymentPageUrl present. 
       * Which presentation mechanism to use (SDK drawer vs. hosted-page browser)
       * is a caller-side UI decision. Return the session, when caller finishes, then poll.
       */
      if (data.moonpayChargeId && data.moonpayPaymentPageUrl) {
        // The app cannot tell whether the user paid on the MoonPay page, so it counts as under way.
        await trackPending();
        return {
          kind: 'awaiting_crypto_payment',
          correlationId,
          orderId: data.orderId,
          pricing: await resolvePricing(data.pricing, correlationId),
          moonpayChargeId: data.moonpayChargeId,
          moonpayPaymentPageUrl: data.moonpayPaymentPageUrl,
        };
      }

      /**
       * DEVICE_WALLET — userOperations present (an array of ordered calls; the
       * BFF's OpenAPI spec wrongly declares a single {to, data} object, so the
       * generated type is cast past and each call checked at runtime). Caller must
       * sign and submit it (sendUserOperation) before any polling starts;
       * unlike FIAT/CRYPTO, payment has not happened yet at this point, so
       * returning here rather than polling is deliberate.
       */
      const rawUserOperations = data.userOperations as unknown;
      const isValidCall = (op: unknown): op is { to: string; data: string } =>
        !!op && typeof (op as { to?: unknown }).to === 'string' && typeof (op as { data?: unknown }).data === 'string';
      if (Array.isArray(rawUserOperations) && rawUserOperations.length > 0 && rawUserOperations.every(isValidCall)) {
        // The caller removes it again if the passkey prompt is cancelled.
        await trackPending();
        return {
          kind: 'awaiting_device_wallet_payment',
          correlationId,
          orderId: data.orderId,
          pricing: await resolvePricing(data.pricing, correlationId),
          userOperations: rawUserOperations,
          paymentSessionExpiresAt: data.paymentSessionExpiresAt ?? null,
        };
      }

      /**
       * COUPON (code and credit cover everything) — no payment fields, the
       * server completes the order. An idempotent replay of any rail also has
       * no payment fields and lands here; polling yields its true state.
       */
      await trackPending();
      const order = await pollToTerminal(correlationId, options.onPollUpdate);
      return { kind: 'terminal', order, correlationId, pricing: data.pricing ?? order.pricing };
    },

    onSuccess: async (result) => {
      if (result.kind !== 'terminal') return;
      if (result.order.esimId) {
        await SecureStore.setItemAsync(ESIM_ID_KEY, result.order.esimId);
      }
      await removePendingOrder(result.correlationId);
      await queryClient.invalidateQueries({ queryKey: [DEVICE_ORDERS_KEY] });
      await queryClient.invalidateQueries({ queryKey: [PENDING_ORDERS_KEY] });
    },
  });
}
