import { isAxiosError } from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { cancelOrder, getOrderStatus, submitOrder } from '@/lib/api/bff/order';
import type { CreateOrderRequest, CreateOrderResponse } from '@/lib/api/bff/order';
import { logger } from '@/lib/logger';

type Submission = { data: CreateOrderResponse; correlationId: string };

// No response at all (timeout, dropped connection): the backend may still have created the order.
function isNoResponse(err: unknown): boolean {
  return isAxiosError(err) && !err.response;
}

function hasPaymentSession(data: CreateOrderResponse): boolean {
  return !!(data.clientSecret || data.moonpayPaymentPageUrl || data.userOperations);
}

// A replayed order still waiting on a payment this app never received, so it can never be paid from here.
async function isUnpayableReplay(key: string): Promise<boolean> {
  const status = await getOrderStatus(key).catch(() => null);
  return status?.orderStatus === 'PAYMENT_PENDING' && (status.pricing?.railAmountCents ?? 0) > 0;
}

/**
 * Creates orders so a retry after a timeout never makes a second one.
 *
 * After a request that got no response, the next submit of the same request reuses its idempotency
 * key, so the backend returns the order it already made. If that order is waiting on a payment
 * session the app never received, it is cancelled and a fresh order is created in its place.
 * Any reply from the backend, or a changed request, starts over with a new key.
 */
export function createOrderSubmitter() {
  let retry: { key: string; request: string } | null = null;

  async function attempt(request: CreateOrderRequest, fingerprint: string, key: string): Promise<Submission> {
    try {
      return await submitOrder(request, key);
    } catch (err) {
      if (isNoResponse(err)) retry = { key, request: fingerprint };
      throw err;
    }
  }

  return async function submit(request: CreateOrderRequest): Promise<Submission> {
    const fingerprint = JSON.stringify(request);
    const reusedKey = retry?.request === fingerprint ? retry.key : null;
    retry = null;

    const first = await attempt(request, fingerprint, reusedKey ?? uuidv4());
    if (!reusedKey || hasPaymentSession(first.data) || !(await isUnpayableReplay(reusedKey))) return first;

    try {
      await cancelOrder(reusedKey);
    } catch (err) {
      // Not cancellable means it moved on; the caller polls it to its real state.
      logger.warn('CHECKOUT_STALE_ORDER_CANCEL_FAILED', { correlationId: reusedKey, err });
      return first;
    }
    logger.debug('CHECKOUT_STALE_ORDER_REPLACED', { correlationId: reusedKey });
    return attempt(request, fingerprint, uuidv4());
  };
}
