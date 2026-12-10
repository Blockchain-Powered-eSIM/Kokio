import AsyncStorage from '@react-native-async-storage/async-storage';
import { AxiosError } from 'axios';
import { cancelOrder, getOrderStatus, OrderNotFoundError, previewOrder, submitOrder } from '@/lib/api/bff/order';
import type { CreateOrderRequest, OrderPricing } from '@/lib/api/bff/order';
import { BffError } from '@/lib/api/bff/errors';
import { createOrderSubmitter, releaseSavedOrderHolds } from '../order-submitter';
import { readSavedOrder, saveOrder } from '../saved-order';
import type { SavedOrder } from '../saved-order';

jest.mock('@/lib/api/bff/order', () => ({
  ...jest.requireActual('@/lib/api/bff/order'),
  submitOrder:    jest.fn(),
  getOrderStatus: jest.fn(),
  cancelOrder:    jest.fn(),
  previewOrder:   jest.fn(),
}));

let mockKeyCounter = 0;
jest.mock('uuid', () => ({ v4: jest.fn(() => `key-${++mockKeyCounter}`) }));

const mockSubmit = submitOrder as jest.Mock;
const mockStatus = getOrderStatus as jest.Mock;
const mockCancel = cancelOrder as jest.Mock;
const mockPreview = previewOrder as jest.Mock;

const REQUEST: CreateOrderRequest = { catalogueId: 'plan-1', isNewESim: true, paymentMethod: 'FIAT', useStoreCredit: false };
const OTHER_REQUEST: CreateOrderRequest = { ...REQUEST, catalogueId: 'plan-2' };

const timeout = () => new AxiosError('timeout of 30000ms exceeded', 'ECONNABORTED');
const session = (key: string) => ({ data: { orderId: `order-${key}`, clientSecret: 'secret' }, correlationId: key });
const replay = (key: string) => ({ data: { orderId: `order-${key}` }, correlationId: key });
const keysSent = () => mockSubmit.mock.calls.map((call) => call[1]);

const PRICING: OrderPricing = {
  listPriceCents: 1000, codeDiscountCents: 0, creditAppliedCents: 0, railAmountCents: 1000,
  paymentMethod: 'FIAT', code: null, codeKind: null,
};

const seed = (overrides: Partial<SavedOrder> = {}) => saveOrder({
  correlationId: 'saved-key', orderId: 'order-saved', request: JSON.stringify(REQUEST), pricing: PRICING,
  session: { clientSecret: 'saved-secret' }, paymentStarted: false, createdAt: Date.now(), ...overrides,
});
const pending = () => ({ orderStatus: 'PAYMENT_PENDING', orderId: 'order-saved' });

beforeEach(async () => {
  jest.clearAllMocks();
  mockKeyCounter = 0;
  await AsyncStorage.clear();
});

describe('createOrderSubmitter', () => {
  it('reuses the key when the previous attempt got no response', async () => {
    const submit = createOrderSubmitter();
    mockSubmit.mockRejectedValueOnce(timeout()).mockResolvedValueOnce(session('key-1'));

    await expect(submit(REQUEST)).rejects.toThrow('timeout');
    await submit(REQUEST);

    expect(keysSent()).toEqual(['key-1', 'key-1']);
  });

  it('uses a new key after the backend replied with an error', async () => {
    const submit = createOrderSubmitter();
    mockSubmit.mockRejectedValueOnce({ status: 400, data: {} }).mockResolvedValueOnce(session('key-2'));

    await expect(submit(REQUEST)).rejects.toBeTruthy();
    await submit(REQUEST);

    expect(keysSent()).toEqual(['key-1', 'key-2']);
  });

  it('uses a new key when the request changed', async () => {
    const submit = createOrderSubmitter();
    mockSubmit.mockRejectedValueOnce(timeout()).mockResolvedValueOnce(session('key-2'));

    await expect(submit(REQUEST)).rejects.toThrow('timeout');
    await submit(OTHER_REQUEST);

    expect(keysSent()).toEqual(['key-1', 'key-2']);
  });

  it('cancels an unpayable replayed order and creates a fresh one', async () => {
    const submit = createOrderSubmitter();
    mockSubmit
      .mockRejectedValueOnce(timeout())
      .mockResolvedValueOnce(replay('key-1'))
      .mockResolvedValueOnce(session('key-2'));
    mockStatus.mockResolvedValue({ orderStatus: 'PAYMENT_PENDING', pricing: { railAmountCents: 400 } });
    mockCancel.mockResolvedValue({});

    await expect(submit(REQUEST)).rejects.toThrow('timeout');
    const result = await submit(REQUEST);

    expect(mockCancel).toHaveBeenCalledWith('key-1');
    expect(keysSent()).toEqual(['key-1', 'key-1', 'key-2']);
    expect(result.correlationId).toBe('key-2');
  });

  it('keeps a replayed order that needs no payment, so the caller polls it', async () => {
    const submit = createOrderSubmitter();
    mockSubmit.mockRejectedValueOnce(timeout()).mockResolvedValueOnce(replay('key-1'));
    mockStatus.mockResolvedValue({ orderStatus: 'PAYMENT_PENDING', pricing: { railAmountCents: 0 } });

    await expect(submit(REQUEST)).rejects.toThrow('timeout');
    const result = await submit(REQUEST);

    expect(mockCancel).not.toHaveBeenCalled();
    expect(result.correlationId).toBe('key-1');
  });

  it('keeps the replayed order when it can no longer be cancelled', async () => {
    const submit = createOrderSubmitter();
    mockSubmit.mockRejectedValueOnce(timeout()).mockResolvedValueOnce(replay('key-1'));
    mockStatus.mockResolvedValue({ orderStatus: 'PAYMENT_PENDING', pricing: { railAmountCents: 400 } });
    mockCancel.mockRejectedValue(new Error('ORDER_NOT_CANCELLABLE'));

    await expect(submit(REQUEST)).rejects.toThrow('timeout');
    const result = await submit(REQUEST);

    expect(keysSent()).toEqual(['key-1', 'key-1']);
    expect(result.correlationId).toBe('key-1');
  });
});

describe('createOrderSubmitter with a saved order', () => {
  it('saves a new order that has a payment session', async () => {
    mockSubmit.mockResolvedValueOnce({ data: { orderId: 'order-key-1', clientSecret: 'secret', pricing: PRICING }, correlationId: 'key-1' });

    await createOrderSubmitter()(REQUEST);

    expect(await readSavedOrder()).toMatchObject({
      correlationId: 'key-1', session: { clientSecret: 'secret' }, paymentStarted: false, pricing: PRICING,
    });
  });

  it('continues the same order when nothing changed', async () => {
    await seed();
    mockStatus.mockResolvedValue(pending());
    mockPreview.mockResolvedValue(PRICING);

    const result = await createOrderSubmitter()(REQUEST);

    expect(mockSubmit).not.toHaveBeenCalled();
    expect(mockCancel).not.toHaveBeenCalled();
    expect(result).toEqual({
      data: { orderId: 'order-saved', pricing: PRICING, clientSecret: 'saved-secret' }, correlationId: 'saved-key',
    });
  });

  it('replaces the order when the price changed', async () => {
    await seed();
    mockStatus.mockResolvedValue(pending());
    mockPreview.mockResolvedValue({ ...PRICING, railAmountCents: 900 });
    mockCancel.mockResolvedValue({});
    mockSubmit.mockResolvedValueOnce(session('key-1'));

    const result = await createOrderSubmitter()(REQUEST);

    expect(mockCancel).toHaveBeenCalledWith('saved-key');
    expect(result.correlationId).toBe('key-1');
    expect((await readSavedOrder())?.correlationId).toBe('key-1');
  });

  it('replaces the order when the request changed', async () => {
    await seed();
    mockStatus.mockResolvedValue(pending());
    mockCancel.mockResolvedValue({});
    mockSubmit.mockResolvedValueOnce(session('key-1'));

    const result = await createOrderSubmitter()(OTHER_REQUEST);

    expect(mockPreview).not.toHaveBeenCalled();
    expect(mockCancel).toHaveBeenCalledWith('saved-key');
    expect(result.correlationId).toBe('key-1');
  });

  it('never continues a device wallet order, so its quote is always fresh', async () => {
    await seed({ session: undefined });
    mockStatus.mockResolvedValue(pending());
    mockCancel.mockResolvedValue({});
    mockSubmit.mockResolvedValueOnce(session('key-1'));

    const result = await createOrderSubmitter()(REQUEST);

    expect(mockCancel).toHaveBeenCalledWith('saved-key');
    expect(result.correlationId).toBe('key-1');
  });

  it('only shows the result of a started payment for the same order', async () => {
    await seed({ paymentStarted: true });
    mockStatus.mockResolvedValue(pending());

    const result = await createOrderSubmitter()(REQUEST);

    expect(mockSubmit).not.toHaveBeenCalled();
    expect(mockCancel).not.toHaveBeenCalled();
    expect(result).toEqual({ data: { orderId: 'order-saved' }, correlationId: 'saved-key' });
  });

  it('leaves a started payment alone when a different order is bought', async () => {
    await seed({ paymentStarted: true });
    mockStatus.mockResolvedValue(pending());
    mockSubmit.mockResolvedValueOnce(session('key-1'));

    const result = await createOrderSubmitter()(OTHER_REQUEST);

    expect(mockCancel).not.toHaveBeenCalled();
    expect(result.correlationId).toBe('key-1');
  });

  it('creates a new order once the saved one has failed', async () => {
    await seed({ paymentStarted: true });
    mockStatus.mockResolvedValue({ orderStatus: 'PAYMENT_FAILED', orderId: 'order-saved' });
    mockSubmit.mockResolvedValueOnce(session('key-1'));

    const result = await createOrderSubmitter()(REQUEST);

    expect(mockCancel).not.toHaveBeenCalled();
    expect(result.correlationId).toBe('key-1');
  });

  it('shows the saved order when a payment landed before the cancel', async () => {
    await seed();
    mockStatus.mockResolvedValue(pending());
    mockPreview.mockResolvedValue({ ...PRICING, railAmountCents: 900 });
    mockCancel.mockRejectedValue(new BffError('ORDER_NOT_CANCELLABLE', 409));

    const result = await createOrderSubmitter()(REQUEST);

    expect(mockSubmit).not.toHaveBeenCalled();
    expect(result.correlationId).toBe('saved-key');
    expect(await readSavedOrder()).toBeNull();
  });

  it('creates no order when the cancel fails, so no second one appears', async () => {
    await seed();
    mockStatus.mockResolvedValue(pending());
    mockCancel.mockRejectedValue(timeout());

    await expect(createOrderSubmitter()(OTHER_REQUEST)).rejects.toThrow('timeout');

    expect(mockSubmit).not.toHaveBeenCalled();
    expect((await readSavedOrder())?.correlationId).toBe('saved-key');
  });

  it('ignores a saved order older than a day', async () => {
    await seed({ createdAt: Date.now() - 25 * 60 * 60 * 1000 });
    mockSubmit.mockResolvedValueOnce(session('key-1'));

    const result = await createOrderSubmitter()(REQUEST);

    expect(mockStatus).not.toHaveBeenCalled();
    expect(result.correlationId).toBe('key-1');
  });

  it('never cancels a MoonPay order, since the user may have paid on that page', async () => {
    await seed({ session: { moonpayChargeId: 'chg', moonpayPaymentPageUrl: 'https://pay' } });
    mockStatus.mockResolvedValue(pending());
    mockSubmit.mockResolvedValueOnce(session('key-1'));

    const result = await createOrderSubmitter()(OTHER_REQUEST);

    expect(mockCancel).not.toHaveBeenCalled();
    expect(result.correlationId).toBe('key-1');
  });

  it('creates a new order when the saved one is not found', async () => {
    await seed();
    mockStatus.mockRejectedValue(new OrderNotFoundError());
    mockSubmit.mockResolvedValueOnce(session('key-1'));

    const result = await createOrderSubmitter()(REQUEST);

    expect(mockCancel).not.toHaveBeenCalled();
    expect(result.correlationId).toBe('key-1');
  });
});

describe('releaseSavedOrderHolds', () => {
  const WITH_CODE: OrderPricing = { ...PRICING, code: 'SAVE10', codeKind: 'COUPON', codeDiscountCents: 100 };

  it('cancels a saved order that holds a code', async () => {
    await seed({ pricing: WITH_CODE });
    mockCancel.mockResolvedValue({});

    expect(await releaseSavedOrderHolds()).toBe(true);
    expect(mockCancel).toHaveBeenCalledWith('saved-key');
    expect(await readSavedOrder()).toBeNull();
  });

  it('cancels a saved order that holds store credit', async () => {
    await seed({ pricing: { ...PRICING, creditAppliedCents: 200 } });
    mockCancel.mockResolvedValue({});

    expect(await releaseSavedOrderHolds()).toBe(true);
  });

  it('keeps an order without a code or credit, so it can still be continued', async () => {
    await seed();

    expect(await releaseSavedOrderHolds()).toBe(false);
    expect(mockCancel).not.toHaveBeenCalled();
  });

  it('leaves started payments and MoonPay orders alone', async () => {
    await seed({ pricing: WITH_CODE, paymentStarted: true });
    expect(await releaseSavedOrderHolds()).toBe(false);

    await seed({ pricing: WITH_CODE, session: { moonpayPaymentPageUrl: 'https://pay' } });
    expect(await releaseSavedOrderHolds()).toBe(false);

    expect(mockCancel).not.toHaveBeenCalled();
  });

  it('keeps the order saved when the cancel is refused', async () => {
    await seed({ pricing: WITH_CODE });
    mockCancel.mockRejectedValue(new BffError('ORDER_NOT_CANCELLABLE', 409));

    expect(await releaseSavedOrderHolds()).toBe(false);
    expect((await readSavedOrder())?.correlationId).toBe('saved-key');
  });
});
