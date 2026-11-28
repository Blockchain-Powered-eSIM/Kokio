import { AxiosError } from 'axios';
import { cancelOrder, getOrderStatus, submitOrder } from '@/lib/api/bff/order';
import type { CreateOrderRequest } from '@/lib/api/bff/order';
import { createOrderSubmitter } from '../order-submitter';

jest.mock('@/lib/api/bff/order', () => ({
  submitOrder:    jest.fn(),
  getOrderStatus: jest.fn(),
  cancelOrder:    jest.fn(),
}));

let mockKeyCounter = 0;
jest.mock('uuid', () => ({ v4: jest.fn(() => `key-${++mockKeyCounter}`) }));

const mockSubmit = submitOrder as jest.Mock;
const mockStatus = getOrderStatus as jest.Mock;
const mockCancel = cancelOrder as jest.Mock;

const REQUEST: CreateOrderRequest = { catalogueId: 'plan-1', isNewESim: true, paymentMethod: 'FIAT', useStoreCredit: false };
const OTHER_REQUEST: CreateOrderRequest = { ...REQUEST, catalogueId: 'plan-2' };

const timeout = () => new AxiosError('timeout of 30000ms exceeded', 'ECONNABORTED');
const session = (key: string) => ({ data: { orderId: `order-${key}`, clientSecret: 'secret' }, correlationId: key });
const replay = (key: string) => ({ data: { orderId: `order-${key}` }, correlationId: key });
const keysSent = () => mockSubmit.mock.calls.map((call) => call[1]);

beforeEach(() => {
  jest.clearAllMocks();
  mockKeyCounter = 0;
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
