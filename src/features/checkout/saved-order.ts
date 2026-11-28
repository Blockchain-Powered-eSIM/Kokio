import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CreateOrderResponse, OrderPricing } from '@/lib/api/bff/order';
import { logger } from '@/lib/logger';
import { SAVED_ORDER_STORAGE_KEY } from '@/lib/storage/keys';

// What reopens the same payment: the card secret or the MoonPay page. Device wallet orders have none.
export type SavedSession = Pick<CreateOrderResponse, 'clientSecret' | 'moonpayChargeId' | 'moonpayPaymentPageUrl'>;

/** The last unpaid order, kept so the next Pay tap can continue it instead of creating another. */
export type SavedOrder = {
  correlationId: string;
  orderId: string;
  /** The order request as JSON, to tell whether a later Pay tap is for the same order. */
  request: string;
  pricing?: OrderPricing;
  session?: SavedSession;
  /** Set once the card is confirmed or the wallet payment is sent. Such an order is never resumed or cancelled. */
  paymentStarted: boolean;
  createdAt: number;
};

export async function readSavedOrder(): Promise<SavedOrder | null> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_ORDER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedOrder) : null;
  } catch (err) {
    logger.warn('SAVED_ORDER_READ_FAILED', { err });
    return null;
  }
}

// A failed write only loses the chance to continue the order, so it never fails the checkout.
async function write(order: SavedOrder | null): Promise<void> {
  try {
    if (order) await AsyncStorage.setItem(SAVED_ORDER_STORAGE_KEY, JSON.stringify(order));
    else await AsyncStorage.removeItem(SAVED_ORDER_STORAGE_KEY);
  } catch (err) {
    logger.warn('SAVED_ORDER_WRITE_FAILED', { err });
  }
}

export function saveOrder(order: SavedOrder): Promise<void> {
  return write(order);
}

export async function setSavedOrderPaymentStarted(correlationId: string, paymentStarted: boolean): Promise<void> {
  const saved = await readSavedOrder();
  if (saved?.correlationId === correlationId) await write({ ...saved, paymentStarted });
}

/** Clears the saved order, or only when it is the given one. */
export async function clearSavedOrder(correlationId?: string): Promise<void> {
  if (correlationId) {
    const saved = await readSavedOrder();
    if (saved?.correlationId !== correlationId) return;
  }
  await write(null);
}
