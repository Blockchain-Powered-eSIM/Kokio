import { BffError , unwrapBffResponse, unwrapBffResponseWithCorrelation } from './client'; 
import type { components } from './generated/kokio-bff';
import api from '@/lib/api/http-client';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '@/lib/logger';

type CreateOrderRequest  = components['schemas']['CreateOrderRequest'];
type CreateOrderResponse = components['schemas']['CreateOrderResponse'];
type OrderStatusResponse = components['schemas']['OrderStatusResponse'];
type OrderListItem       = components['schemas']['OrderListItem'];
type OrderListResponse   = components['schemas']['OrderListResponse'];
type SubmitPaymentResponse = components['schemas']['SubmitPaymentResponse'];
type OrderPricing        = components['schemas']['OrderPricing'];

export type CancelOrderResponse = components['schemas']['CancelOrderResponse'];
export type InstallationDetails = components['schemas']['InstallationDetails'];

export type { CreateOrderRequest, CreateOrderResponse, OrderStatusResponse, OrderListItem, OrderListResponse, OrderPricing };

// ─── Order functions ──────────────────────────────────────────────────────────

// Single order-creation call for every payment method.
export function submitOrder(
  request: CreateOrderRequest,
  idempotencyKey: string = uuidv4(),
): Promise<{ data: CreateOrderResponse; correlationId: string }> {
  return unwrapBffResponseWithCorrelation<CreateOrderResponse>(
    api.post('/order', request as Record<string, unknown>, {
      headers: { 'x-correlation-id': idempotencyKey },
    }),
  ).then((r) => ({ ...r, correlationId: idempotencyKey }));
}
 

export function previewOrder(request: CreateOrderRequest): Promise<OrderPricing> {
  return unwrapBffResponse<OrderPricing>(api.post('/order/preview', request as Record<string, unknown>));
}

export async function getOrderStatus(idempotencyKey: string): Promise<OrderStatusResponse> {
  try {
    return await unwrapBffResponse<OrderStatusResponse>(api.get(`/order/${idempotencyKey}`));
  } catch (err) {
    if (err instanceof BffError && err.httpStatus === 404 && err.code !== 'ACCOUNT_DELETED') {
      throw new OrderNotFoundError();
    }
    throw err;
  }
}

// Recovery fallback for a DEVICE_WALLET order whose payment webhook hasn't
// landed yet — records the hash so a reconcile job can classify it. Not
// needed on the happy path, and a no-op if the order already advanced.
export function submitPaymentHash(
  idempotencyKey: string,
  userOperationHash: string,
): Promise<SubmitPaymentResponse> {
  return unwrapBffResponse<SubmitPaymentResponse>(
    api.post(`/order/${idempotencyKey}/payment-submission`, { userOperationHash }),
  );
}

// Irreversible: a payment that completes after cancelling is not matched or
// refunded. Call only after the user has confirmed they understand that.
export function cancelOrder(idempotencyKey: string): Promise<CancelOrderResponse> {
  return unwrapBffResponse<CancelOrderResponse>(
    api.post(`/order/${idempotencyKey}/cancel`),
  );
}

export function getOrderList(page = 1, pageSize = 25): Promise<OrderListResponse> {
  return unwrapBffResponse<OrderListResponse>(
    api.get('/order/list', { params: { page, pageSize } }),
  );
}

// Terminal states — stop polling immediately on any of these.
// In-progress states (CREATED, PAYMENT_PENDING, PAYMENT_VERIFIED, VENDOR_PROCESSING,
// ESIM_PROVISIONED, VENDOR_RETRY_PENDING, ON_CHAIN_SUBMITTED) keep polling.
export const TERMINAL_ORDER_STATUSES = new Set([
  'COMPLETED',
  'ESIM_PROVISIONED_PENDING_CHAIN',
  'PAYMENT_FAILED',
  'ABANDONED',
  'VENDOR_FAILED',
  'ESIM_PROVISION_FAILED',
  'ON_CHAIN_FAILED',
]);

export function isOrderSuccess(status: string): boolean {
  return status === 'COMPLETED' || status === 'ESIM_PROVISIONED_PENDING_CHAIN';
}

/**
 * Thrown when GET /order/{idempotencyKey} returns HTTP 404 (other than ACCOUNT_DELETED),
 * meaning no order exists for this idempotency key + device.
 * It should only occur transiently, if at all, immediately after creation.
 * Not retried.
 */
export class OrderNotFoundError extends Error {
  constructor() {
    super('No order found for this correlation ID');
    this.name = 'OrderNotFoundError';
  }
}

/** Thrown when polling gives up before the order settles. The order may still complete. */
export class OrderPollTimeoutError extends Error {
  /** The last status seen, or null when no status came back. */
  readonly lastStatus: string | null;
  constructor(lastStatus: string | null) {
    super('Order confirmation timed out');
    this.name = 'OrderPollTimeoutError';
    this.lastStatus = lastStatus;
  }
}

/** True once the backend has the payment, so only the eSIM is still pending. */
export function isPaymentConfirmed(status: string | null): boolean {
  return status != null && status !== 'CREATED' && status !== 'PAYMENT_PENDING';
}

export type PollUpdate =
  | { kind: 'status'; orderStatus: string }
  | { kind: 'retrying'; attempt: number; waitMs: number };

export type PollOrderStatusOptions = {
  // Steady-state cadence between polls. Default 4000ms.
  intervalMs?: number;
  // Total budget, including any 429 backoff waits. Default 30000ms.
  maxDurationMs?: number;
  onUpdate?: (update: PollUpdate) => void;
};

const DEFAULT_POLL_INTERVAL_MS = 4000;
const DEFAULT_POLL_MAX_DURATION_MS = 30000;
const BACKOFF_CAP_MS = 8000;

export async function pollOrderStatus(
  idempotencyKey: string,
  options: PollOrderStatusOptions = {},
): Promise<OrderStatusResponse> {
  const intervalMs = options.intervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const maxDurationMs = options.maxDurationMs ?? DEFAULT_POLL_MAX_DURATION_MS;
  const onUpdate = options.onUpdate;

  const deadline = Date.now() + maxDurationMs;
  let backoffMs = intervalMs;
  let retryAttempt = 0;
  let lastStatus: string | null = null;

  while (Date.now() < deadline) {
    let status: OrderStatusResponse;
    try {
      status = await getOrderStatus(idempotencyKey);
    } catch (err) {
      // Throttled and capped exponential backoff.
      if (!(err instanceof BffError) || err.httpStatus !== 429) throw err;

      retryAttempt += 1;
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      const waitMs = Math.min(backoffMs, remaining);
      logger.debug('ESIM_POLL_RATE_LIMITED', { idempotencyKey, attempt: retryAttempt, waitMs });
      onUpdate?.({ kind: 'retrying', attempt: retryAttempt, waitMs });
      await new Promise<void>((r) => setTimeout(r, waitMs));
      backoffMs = Math.min(backoffMs * 2, BACKOFF_CAP_MS);
      continue;
    }

    logger.debug('ESIM_POLL_STATUS', { status });

    if (!status.orderId) throw new OrderNotFoundError();
    if (TERMINAL_ORDER_STATUSES.has(status.orderStatus)) return status;
    lastStatus = status.orderStatus;

    onUpdate?.({ kind: 'status', orderStatus: status.orderStatus });
    backoffMs = intervalMs; // reset after any successful, non-throttled call

    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    await new Promise<void>((r) => setTimeout(r, Math.min(intervalMs, remaining)));
  }

  throw new OrderPollTimeoutError(lastStatus);
}
