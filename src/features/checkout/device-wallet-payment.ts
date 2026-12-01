import type { Kokio } from "kokio-sdk";
import { OrderPollTimeoutError, pollOrderStatus, submitPaymentHash } from "@/lib/api/bff/order";
import type { OrderStatusResponse, PollUpdate } from "@/lib/api/bff/order";
import { logger } from "@/lib/logger";
import { sendAndConfirmUserOperation } from "@/lib/chain/send-user-operation";
import type { CheckoutIntent } from "@/lib/chain/allowed-calls";

// How long to wait for the chain webhook to confirm a device-wallet payment
// before submitting the signed hash ourselves as a recovery fallback.
const DEVICE_WALLET_PAYMENT_SUBMISSION_DELAY_MS = 25000;

// Longer than the default poll budget (30s, tuned for Stripe/MoonPay's
// near-instant webhooks): a device-wallet payment's confirmation depends on
// the chain webhook's own wait for `safe` L1 finality, which real-device
// testing showed can run past 30s even when the payment actually succeeded.
const DEVICE_WALLET_PAYMENT_POLL_MAX_DURATION_MS = 120000;

// GET /order/{idempotencyKey} shares a 20 requests per minute per-device
// limit (per deviceWalletAddress) with /esim, /order/list, /coupon/{code},
// and /order/preview. A device-wallet payment's confirmation depends on the
// chain webhook's `safe` L1 finality, which takes 30s+. Polling faster
// wouldn't surface the status sooner; 8s (7.5 req/min) leaves headroom for
// concurrent traffic.
const DEVICE_WALLET_PAYMENT_POLL_INTERVAL_MS = 8000;

/**
 * Sends the order's payment calls (a token transfer when the eSIM wallet is short, then the
 * purchase) from the device wallet and waits until they are mined. Refuses calls that do not
 * match `intent`. Returns the user operation hash; throws if the calls reverted.
 */
export async function sendDeviceWalletPayment(
  sdk: Kokio,
  userOperations: { to: string; data: string }[],
  intent: CheckoutIntent,
): Promise<`0x${string}`> {
  const { userOpHash } = await sendAndConfirmUserOperation(
    sdk,
    userOperations.map((op) => ({ to: op.to as `0x${string}`, data: op.data as `0x${string}` })),
    intent,
  );
  return userOpHash;
}

/**
 * Polls until the backend confirms the order paid by `hash`. Resolves with
 * null if it does not settle in time.
 */
export async function waitForDeviceWalletOrder(
  correlationId: string,
  hash: `0x${string}`,
  onUpdate: (update: PollUpdate) => void,
): Promise<OrderStatusResponse | null> {
  // The chain webhook confirms this order independently of anything the
  // client does; submitting the hash early would only add a wasted call
  // on the common case where the webhook lands first. Submit it once,
  // only if the webhook still hasn't confirmed after a reasonable wait.
  const fallbackTimer = setTimeout(() => {
    submitPaymentHash(correlationId, hash).catch((err) => {
      logger.error('DEVICE_WALLET_PAYMENT_SUBMISSION_FAILED', { err });
    });
  }, DEVICE_WALLET_PAYMENT_SUBMISSION_DELAY_MS);

  try {
    return await pollOrderStatus(correlationId, {
      onUpdate,
      maxDurationMs: DEVICE_WALLET_PAYMENT_POLL_MAX_DURATION_MS,
      intervalMs: DEVICE_WALLET_PAYMENT_POLL_INTERVAL_MS,
    });
  } catch (err) {
    // Checkout shows a timed-out order as still processing.
    if (err instanceof OrderPollTimeoutError) throw err;
    return null;
  } finally {
    clearTimeout(fallbackTimer);
  }
}
