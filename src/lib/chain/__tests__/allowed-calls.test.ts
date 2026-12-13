import { encodeFunctionData, erc20Abi, pad, stringToHex, type Address, type Hex } from 'viem';
import { ESIMWallet } from 'kokio-sdk/abis';
import { assertCallsAllowed, DisallowedCallError, type Call, type SigningIntent } from '../allowed-calls';

const TOKEN: Address = '0x00000000000000000000000000000000000000aa';
const ESIM_WALLET: Address = '0x00000000000000000000000000000000000000e1';
const OTHER: Address = '0x00000000000000000000000000000000000000bb';
const ORDER_ID = '65a1b2c3d4e5f6a7b8c9d0e1';
const PRICE_CENTS = 4650;
const QUOTE = 46_500_000n; // 46.50 in a 6 decimal token

function makeSdk({ held = 0n, ownsESIMWallet = true, quote = QUOTE } = {}) {
  return {
    deviceWallet: { isValidESIMWallet: jest.fn().mockResolvedValue(ownsESIMWallet) },
    paymentAdapter: {
      resolveAsset: jest.fn().mockResolvedValue({ token: TOKEN }),
      quote: jest.fn().mockResolvedValue(quote),
    },
    smartAccountClient: { readContract: jest.fn().mockResolvedValue(held) },
  } as never as Parameters<typeof assertCallsAllowed>[0];
}

const checkout: SigningIntent = { kind: 'checkout', orderId: ORDER_ID, asset: 'USDC', priceUSDCents: PRICE_CENTS };

function buyCall({
  to = ESIM_WALLET,
  price = BigInt(PRICE_CENTS),
  asset = 'USDC',
  maxAmountIn = QUOTE,
  reference = pad(`0x${ORDER_ID}`, { size: 32 }),
}: { to?: Address; price?: bigint; asset?: string; maxAmountIn?: bigint; reference?: Hex } = {}): Call {
  return {
    to,
    data: encodeFunctionData({
      abi: ESIMWallet,
      functionName: 'buyDataBundleWithToken',
      args: [{ id: pad('0x01', { size: 32 }), priceUSDCents: price, settlement: 0 }, stringToHex(asset, { size: 32 }), maxAmountIn, reference],
    }),
  };
}

function transferCall(recipient: Address, amount: bigint, token: Address = TOKEN): Call {
  return { to: token, data: encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [recipient, amount] }) };
}

async function expectDenied(promise: Promise<void>, reason: string) {
  await expect(promise).rejects.toBeInstanceOf(DisallowedCallError);
  await expect(promise).rejects.toMatchObject({ reason: expect.stringContaining(reason) });
}

describe('checkout calls', () => {
  it('allows the purchase alone when the eSIM wallet already holds the price', async () => {
    await expect(assertCallsAllowed(makeSdk({ held: QUOTE }), [buyCall()], checkout)).resolves.toBeUndefined();
  });

  it('allows a transfer of exactly the shortfall before the purchase', async () => {
    const sdk = makeSdk({ held: 6_500_000n });
    const calls = [transferCall(ESIM_WALLET, 40_000_000n), buyCall()];
    await expect(assertCallsAllowed(sdk, calls, checkout)).resolves.toBeUndefined();
  });

  it('allows a transfer of the full price when the eSIM wallet holds nothing', async () => {
    const calls = [transferCall(ESIM_WALLET, QUOTE), buyCall()];
    await expect(assertCallsAllowed(makeSdk(), calls, checkout)).resolves.toBeUndefined();
  });

  it('refuses a transfer larger than the shortfall', async () => {
    const calls = [transferCall(ESIM_WALLET, QUOTE), buyCall()];
    await expectDenied(assertCallsAllowed(makeSdk({ held: 6_500_000n }), calls, checkout), 'transfer amount differs');
  });

  it('refuses a transfer smaller than the shortfall', async () => {
    const calls = [transferCall(ESIM_WALLET, 1n), buyCall()];
    await expectDenied(assertCallsAllowed(makeSdk(), calls, checkout), 'transfer amount differs');
  });

  it('refuses a transfer when the eSIM wallet already holds enough', async () => {
    const calls = [transferCall(ESIM_WALLET, 1n), buyCall()];
    await expectDenied(assertCallsAllowed(makeSdk({ held: QUOTE }), calls, checkout), 'holds enough');
  });

  it('refuses the purchase alone when the eSIM wallet is short', async () => {
    await expectDenied(assertCallsAllowed(makeSdk({ held: 1n }), [buyCall()], checkout), 'is short');
  });

  it('refuses a shortfall transfer to another address', async () => {
    const calls = [transferCall(OTHER, QUOTE), buyCall()];
    await expectDenied(assertCallsAllowed(makeSdk(), calls, checkout), 'another address');
  });

  it('refuses a shortfall transfer of another token', async () => {
    const calls = [transferCall(ESIM_WALLET, QUOTE, OTHER), buyCall()];
    await expectDenied(assertCallsAllowed(makeSdk(), calls, checkout), 'expected token');
  });

  it('refuses an approve in place of the transfer', async () => {
    const approve: Call = {
      to: TOKEN,
      data: encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [OTHER, QUOTE] }),
    };
    await expectDenied(assertCallsAllowed(makeSdk(), [approve, buyCall()], checkout), 'approve is not allowed');
  });

  it('refuses a purchase on an eSIM wallet this wallet does not own', async () => {
    await expectDenied(
      assertCallsAllowed(makeSdk({ held: QUOTE, ownsESIMWallet: false }), [buyCall()], checkout),
      'not owned',
    );
  });

  it('refuses a price other than the one shown', async () => {
    await expectDenied(assertCallsAllowed(makeSdk({ held: QUOTE }), [buyCall({ price: 4651n })], checkout), 'price differs');
  });

  it('refuses another payment token', async () => {
    await expectDenied(assertCallsAllowed(makeSdk({ held: QUOTE }), [buyCall({ asset: 'USDT' })], checkout), 'another token');
  });

  it('refuses a payment reference for another order', async () => {
    const reference = pad('0x65a1b2c3d4e5f6a7b8c9d0e2', { size: 32 });
    await expectDenied(assertCallsAllowed(makeSdk({ held: QUOTE }), [buyCall({ reference })], checkout), 'another order');
  });

  it('accepts a payment reference with a coupon tag in the high bytes', async () => {
    const reference = `0x${'c0'.repeat(20)}${ORDER_ID}` as Hex;
    await expect(assertCallsAllowed(makeSdk({ held: QUOTE }), [buyCall({ reference })], checkout)).resolves.toBeUndefined();
  });

  it('refuses a maximum spend above the quote', async () => {
    await expectDenied(
      assertCallsAllowed(makeSdk({ held: QUOTE }), [buyCall({ maxAmountIn: QUOTE + 1n })], checkout),
      'more than the price',
    );
  });

  it('refuses any other eSIM wallet function', async () => {
    const call: Call = {
      to: ESIM_WALLET,
      data: encodeFunctionData({ abi: ESIMWallet, functionName: 'requestTransferOwnership', args: [OTHER] }),
    };
    await expectDenied(assertCallsAllowed(makeSdk(), [call], checkout), 'requestTransferOwnership is not allowed');
  });

  it('refuses calls that send ETH', async () => {
    const call = { ...buyCall(), value: 1n };
    await expectDenied(assertCallsAllowed(makeSdk({ held: QUOTE }), [call], checkout), 'sends ETH');
  });

  it('refuses three calls', async () => {
    const calls = [transferCall(ESIM_WALLET, 1n), transferCall(ESIM_WALLET, 1n), buyCall()];
    await expectDenied(assertCallsAllowed(makeSdk(), calls, checkout), 'expected 1 or 2 calls');
  });

  it('refuses when an onchain read fails', async () => {
    const sdk = makeSdk();
    (sdk.paymentAdapter!.quote as jest.Mock).mockRejectedValueOnce(new Error('rpc down'));
    await expectDenied(assertCallsAllowed(sdk, [buyCall()], checkout), 'could not read');
  });

  it('refuses when the shown price was not known', async () => {
    const unknownPrice: SigningIntent = { ...checkout, priceUSDCents: undefined };
    await expectDenied(assertCallsAllowed(makeSdk({ held: QUOTE }), [buyCall()], unknownPrice), 'Pay amount not known');
  });

  it('refuses when the payment token was not known', async () => {
    const unknownAsset: SigningIntent = { ...checkout, asset: undefined };
    await expectDenied(assertCallsAllowed(makeSdk({ held: QUOTE }), [buyCall()], unknownAsset), 'payment token not known');
  });
});

describe('send calls', () => {
  const send: SigningIntent = { kind: 'send', token: TOKEN, recipient: OTHER, amount: 5n };

  it('allows one transfer of the confirmed amount to the confirmed recipient', async () => {
    await expect(assertCallsAllowed(makeSdk(), [transferCall(OTHER, 5n)], send)).resolves.toBeUndefined();
  });

  it('refuses another recipient or amount', async () => {
    await expectDenied(assertCallsAllowed(makeSdk(), [transferCall(ESIM_WALLET, 5n)], send), 'another address');
    await expectDenied(assertCallsAllowed(makeSdk(), [transferCall(OTHER, 6n)], send), 'amount differs');
  });

  it('allows an ETH send and refuses one with data', async () => {
    const eth: SigningIntent = { kind: 'send', token: undefined, recipient: OTHER, amount: 5n };
    await expect(assertCallsAllowed(makeSdk(), [{ to: OTHER, value: 5n }], eth)).resolves.toBeUndefined();
    await expectDenied(assertCallsAllowed(makeSdk(), [{ to: OTHER, value: 5n, data: '0x12345678' }], eth), 'carries data');
  });

  it('refuses more than one call', async () => {
    await expectDenied(assertCallsAllowed(makeSdk(), [transferCall(OTHER, 5n), transferCall(OTHER, 5n)], send), 'expected 1 call');
  });
});
