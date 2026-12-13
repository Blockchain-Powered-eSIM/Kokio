import { isAxiosError } from 'axios';
import { v4 as uuidv4 } from 'uuid';
import {
  cancelOrder, getOrderStatus, isOrderSuccess, OrderNotFoundError, previewOrder, submitOrder, TERMINAL_ORDER_STATUSES,
} from '@/lib/api/bff/order';
import type { CreateOrderRequest, CreateOrderResponse, OrderPricing } from '@/lib/api/bff/order';
import { BffError } from '@/lib/api/bff/client';
import { logger } from '@/lib/logger';
import { clearSavedOrder, readSavedOrder, saveOrder } from './saved-order';
import type { SavedOrder } from './saved-order';

type Submission = { data: CreateOrderResponse; correlationId: string };

// The backend abandons an unpaid order after a day, so an older saved one is not worth a call.
const SAVED_ORDER_MAX_AGE_MS = 24 * 60 * 60 * 1000;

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

function samePricing(a: OrderPricing | undefined, b: OrderPricing): boolean {
  return !!a
    && a.listPriceCents === b.listPriceCents
    && a.codeDiscountCents === b.codeDiscountCents
    && a.creditAppliedCents === b.creditAppliedCents
    && a.railAmountCents === b.railAmountCents
    && a.code === b.code;
}

async function priceUnchanged(request: CreateOrderRequest, saved: SavedOrder): Promise<boolean> {
  const current = await previewOrder(request).catch(() => null);
  return !!current && samePricing(saved.pricing, current);
}

// The app cannot tell whether the user paid on the MoonPay page, so such an order is never cancelled.
function isMoonPay(saved: SavedOrder): boolean {
  return !!saved.session?.moonpayPaymentPageUrl;
}

function holdsCodeOrCredit(saved: SavedOrder): boolean {
  return !!saved.pricing?.code || (saved.pricing?.creditAppliedCents ?? 0) > 0;
}

/**
 * Cancels the saved unpaid order when it holds a coupon, referral code or store credit.
 *
 * While held, the backend reports the code as unusable and the credit as spent, so checkout would
 * show them wrongly. Returns whether anything was released. Never throws: if the cancel fails or is
 * refused (a payment may have landed), the order stays saved and the next Pay tap decides again.
 */
export async function releaseSavedOrderHolds(): Promise<boolean> {
  const saved = await readSavedOrder();
  if (!saved || saved.paymentStarted || isMoonPay(saved) || !holdsCodeOrCredit(saved)) return false;
  try {
    await cancelOrder(saved.correlationId);
  } catch (err) {
    logger.warn('CHECKOUT_SAVED_ORDER_RELEASE_FAILED', { correlationId: saved.correlationId, err });
    return false;
  }
  logger.debug('CHECKOUT_SAVED_ORDER_RELEASED', { correlationId: saved.correlationId });
  await clearSavedOrder(saved.correlationId);
  return true;
}

function asReplay(saved: SavedOrder): Submission {
  return { data: { orderId: saved.orderId }, correlationId: saved.correlationId };
}

function savedFrom(submission: Submission, fingerprint: string): SavedOrder {
  const { data, correlationId } = submission;
  const session = data.clientSecret
    ? { clientSecret: data.clientSecret }
    : data.moonpayPaymentPageUrl
      ? { moonpayChargeId: data.moonpayChargeId, moonpayPaymentPageUrl: data.moonpayPaymentPageUrl }
      : undefined;
  return {
    correlationId, orderId: data.orderId, request: fingerprint, pricing: data.pricing,
    session, paymentStarted: false, createdAt: Date.now(),
  };
}

/**
 * Decides what a Pay tap does with the last unpaid order saved on the phone.
 *
 * Returns that order to continue it (same session, or a replay the caller polls), or null to create
 * a new one. An unpaid order that is not continued is cancelled first, which frees its code, store
 * credit and first-order slot for the new order. Throws when the order's state cannot be read or the
 * cancel fails, so a second order is never created next to one that may still be paid.
 */
async function continueSaved(request: CreateOrderRequest, fingerprint: string): Promise<Submission | null> {
  const saved = await readSavedOrder();
  if (!saved) return null;
  if (Date.now() - saved.createdAt > SAVED_ORDER_MAX_AGE_MS) {
    await clearSavedOrder();
    return null;
  }

  let orderStatus: string;
  try {
    orderStatus = (await getOrderStatus(saved.correlationId)).orderStatus;
  } catch (err) {
    if (!(err instanceof OrderNotFoundError)) throw err;
    await clearSavedOrder();
    return null;
  }

  const sameRequest = saved.request === fingerprint;

  // Money may be moving, or the order has moved on: only ever show its result, never pay or cancel it.
  if (saved.paymentStarted || orderStatus !== 'PAYMENT_PENDING') {
    const failed = TERMINAL_ORDER_STATUSES.has(orderStatus) && !isOrderSuccess(orderStatus);
    if (sameRequest && !failed) return asReplay(saved);
    await clearSavedOrder();
    return null;
  }

  // Reopening the same MoonPay charge cannot pay twice, so it skips the price check.
  const moonPay = isMoonPay(saved);
  if (sameRequest && saved.session && (moonPay || (await priceUnchanged(request, saved)))) {
    logger.debug('CHECKOUT_SAVED_ORDER_RESUMED', { correlationId: saved.correlationId });
    return { data: { orderId: saved.orderId, pricing: saved.pricing, ...saved.session }, correlationId: saved.correlationId };
  }
  if (moonPay) {
    await clearSavedOrder();
    return null;
  }

  try {
    await cancelOrder(saved.correlationId);
  } catch (err) {
    // A payment landed after all: show that order if it is the one being bought, else leave it be.
    if (!(err instanceof BffError && err.code === 'ORDER_NOT_CANCELLABLE')) throw err;
    await clearSavedOrder();
    return sameRequest ? asReplay(saved) : null;
  }
  logger.debug('CHECKOUT_SAVED_ORDER_REPLACED', { correlationId: saved.correlationId });
  await clearSavedOrder();
  return null;
}

/**
 * Creates orders so a retry never leaves a second unpaid order behind.
 *
 * The last order with a payment session is saved on the phone and continued or replaced on the next
 * Pay tap (see continueSaved). After a request that got no response, nothing was saved, so the next
 * submit of the same request reuses its idempotency key and the backend returns the order it already
 * made. If that order is waiting on a payment session the app never received, it is cancelled and a
 * fresh order is created in its place.
 */
export function createOrderSubmitter() {
  let retry: { key: string; request: string } | null = null;

  async function attempt(request: CreateOrderRequest, fingerprint: string, key: string): Promise<Submission> {
    let submission: Submission;
    try {
      submission = await submitOrder(request, key);
    } catch (err) {
      if (isNoResponse(err)) retry = { key, request: fingerprint };
      throw err;
    }
    if (hasPaymentSession(submission.data)) await saveOrder(savedFrom(submission, fingerprint));
    return submission;
  }

  return async function submit(request: CreateOrderRequest): Promise<Submission> {
    const fingerprint = JSON.stringify(request);
    const continued = await continueSaved(request, fingerprint);
    if (continued) return continued;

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
