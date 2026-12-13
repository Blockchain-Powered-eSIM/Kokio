import { decodeFunctionData, erc20Abi, isAddressEqual, type Address, type Hex } from 'viem';
import type { Kokio } from 'kokio-sdk';
import { ESIMWallet } from 'kokio-sdk/abis';
import { logger } from '@/lib/logger';
import { toAssetId } from './asset-id';

/** One call the device wallet makes inside a user operation. */
export type Call = { to: Address; data?: Hex; value?: bigint };

/** A plan bought with the Kokio wallet. */
export type CheckoutIntent = {
  kind: 'checkout';
  orderId: string;
  /** Symbol of the token the user chose to pay with, e.g. "USDC". Undefined fails the check. */
  asset: string | undefined;
  /** The amount on the Pay button, in USD cents. Undefined fails the check. */
  priceUSDCents: number | undefined;
};

/** Tokens or ETH sent to a contact. */
export type SendIntent = {
  kind: 'send';
  /** The ERC-20 being sent, or undefined for ETH. */
  token: Address | undefined;
  recipient: Address;
  /** In the token's smallest unit. */
  amount: bigint;
};

/** What the user approved on screen. Calls that do not match it are never signed. */
export type SigningIntent = CheckoutIntent | SendIntent;

/** Thrown before the passkey prompt when the calls do not match what the user approved. */
export class DisallowedCallError extends Error {
  constructor(readonly reason: string) {
    super("This payment couldn't be verified, so it wasn't sent.");
    this.name = 'DisallowedCallError';
  }
}

type WalletReads = Pick<Kokio, 'deviceWallet' | 'paymentAdapter' | 'smartAccountClient'>;
type ReadyWallet = { [K in keyof WalletReads]-?: NonNullable<WalletReads[K]> };

// The order id is the low 12 bytes of the payment reference. The high bytes may carry a coupon tag.
const ORDER_ID_PATTERN = /^[0-9a-f]{24}$/;

function deny(reason: string): never {
  logger.error('DISALLOWED_CALLS', { reason });
  throw new DisallowedCallError(reason);
}

function decodeOrDeny<T>(decode: () => T, reason: string): T {
  try {
    return decode();
  } catch {
    return deny(reason);
  }
}

function sendsNoValue(call: Call): boolean {
  return !call.value;
}

/**
 * Refuses any call list that is not exactly what the intent allows. Every address that receives
 * money is checked onchain, never taken from the backend's word.
 */
export async function assertCallsAllowed(sdk: WalletReads, calls: Call[], intent: SigningIntent): Promise<void> {
  if (intent.kind === 'send') return assertSendAllowed(calls, intent);
  return assertCheckoutAllowed(sdk, calls, intent);
}

function assertTransfer(label: string, call: Call, token: Address, recipient: Address, amount: bigint): void {
  if (!isAddressEqual(call.to, token)) deny(`${label}: call is not to the expected token`);
  if (!sendsNoValue(call)) deny(`${label}: token call sends ETH`);
  const { functionName, args } = decodeOrDeny(
    () => decodeFunctionData({ abi: erc20Abi, data: call.data ?? '0x' }),
    `${label}: not an ERC-20 call`,
  );
  if (functionName !== 'transfer') deny(`${label}: ${functionName} is not allowed`);
  const [to, value] = args as readonly [Address, bigint];
  if (!isAddressEqual(to, recipient)) deny(`${label}: transfer to another address`);
  if (value !== amount) deny(`${label}: transfer amount differs`);
}

function assertSendAllowed(calls: Call[], intent: SendIntent): void {
  if (calls.length !== 1) deny(`send: expected 1 call, got ${calls.length}`);
  const [call] = calls;
  if (intent.token) return assertTransfer('send', call, intent.token, intent.recipient, intent.amount);

  if (!isAddressEqual(call.to, intent.recipient)) deny('send: ETH to another address');
  if (call.value !== intent.amount) deny('send: ETH amount differs');
  if (call.data && call.data !== '0x') deny('send: ETH call carries data');
}

// The backend builds these with the SDK's `buyDataBundleWithTransfer` calls: an optional transfer of
// the shortfall to the eSIM wallet, then the purchase on it. Both are checked against fresh reads.
async function assertCheckoutAllowed(sdk: WalletReads, calls: Call[], intent: CheckoutIntent): Promise<void> {
  const { deviceWallet, paymentAdapter, smartAccountClient } = sdk;
  if (!deviceWallet || !paymentAdapter || !smartAccountClient) deny('checkout: wallet not ready');
  if (calls.length !== 1 && calls.length !== 2) deny(`checkout: expected 1 or 2 calls, got ${calls.length}`);
  if (!calls.every(sendsNoValue)) deny('checkout: a call sends ETH');

  const buy = calls[calls.length - 1];
  const purchase = assertPurchase(buy, intent);

  const reads = await readCheckoutState({ deviceWallet, paymentAdapter, smartAccountClient }, buy.to, purchase);
  if (!reads) deny('checkout: could not read the wallet onchain');
  if (!reads.isOwn) deny('checkout: eSIM wallet is not owned by this wallet');
  if (purchase.maxAmountIn > reads.amountIn) deny('checkout: allows spending more than the price');

  const shortfall = reads.held >= reads.amountIn ? 0n : reads.amountIn - reads.held;
  if (shortfall === 0n) {
    if (calls.length !== 1) deny('checkout: transfer sent although the eSIM wallet holds enough');
    return;
  }
  if (calls.length !== 2) deny('checkout: no transfer although the eSIM wallet is short');
  assertTransfer('checkout', calls[0], reads.token, buy.to, shortfall);
}

// Checks the purchase against what the screen showed. Needs no reads.
function assertPurchase(buy: Call, intent: CheckoutIntent) {
  if (intent.asset === undefined) deny('checkout: payment token not known');
  if (intent.priceUSDCents === undefined) deny('checkout: Pay amount not known');

  const decoded = decodeOrDeny(
    () => decodeFunctionData({ abi: ESIMWallet, data: buy.data ?? '0x' }),
    'checkout: last call is not an eSIM wallet call',
  );
  if (decoded.functionName !== 'buyDataBundleWithToken') deny(`checkout: ${decoded.functionName} is not allowed`);
  const [details, asset, maxAmountIn, paymentReference] = decoded.args as readonly [
    { priceUSDCents: bigint }, Hex, bigint, Hex,
  ];

  if (asset !== toAssetId(intent.asset)) deny('checkout: pays with another token');
  if (details.priceUSDCents !== BigInt(intent.priceUSDCents)) deny('checkout: price differs from the one shown');
  const orderId = intent.orderId.toLowerCase();
  if (!ORDER_ID_PATTERN.test(orderId) || paymentReference.slice(-24).toLowerCase() !== orderId) {
    deny('checkout: payment is for another order');
  }
  return { asset, priceUSDCents: details.priceUSDCents, maxAmountIn };
}

// Undefined when a read fails, so the check fails closed instead of surfacing an RPC error.
async function readCheckoutState(
  { deviceWallet, paymentAdapter, smartAccountClient }: ReadyWallet,
  eSIMWallet: Address,
  { asset, priceUSDCents }: { asset: Hex; priceUSDCents: bigint },
) {
  try {
    const [isOwn, { token }, amountIn] = await Promise.all([
      deviceWallet.isValidESIMWallet(eSIMWallet),
      paymentAdapter.resolveAsset(asset),
      paymentAdapter.quote(asset, priceUSDCents),
    ]);
    const held = await smartAccountClient.readContract({
      address: token,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [eSIMWallet],
    });
    return { isOwn, token, amountIn, held };
  } catch (err) {
    logger.error('ALLOWED_CALLS_READ_FAILED', { err });
    return undefined;
  }
}
