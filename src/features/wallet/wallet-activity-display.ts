import type { ImageSourcePropType } from 'react-native';
import { formatUnits } from 'viem';
import type { WalletActivityEntry } from './wallet-activity';
import type { ActivityEntry } from '@/lib/api/bff/account';
import { truncateDecimals } from './hooks/use-wallet-tokens';
import { checksumAddress, shortenAddress } from './address';
import { DEV_DEVICE_WALLET_PAYMENT_ASSETS, DEVICE_WALLET_PAYMENT_ASSETS } from '@/lib/constants/app';
import { NO_VALUE } from '@/lib/format';

const STABLECOIN_SYMBOLS: ReadonlySet<string> = new Set([
  ...DEVICE_WALLET_PAYMENT_ASSETS,
  ...DEV_DEVICE_WALLET_PAYMENT_ASSETS,
]);

// transaction-details-screen.tsx keys its top icon/color off `type === 'received'`
// specifically - reused here (rather than adding a new field there) so a
// positive event (deployed/granted) gets the green check and a revoked one
// gets the orange X, matching the existing detail screen's logic exactly.
const RECEIVED_TYPE = 'received';

export interface WalletActivityDisplayItem {
  id: string;
  // Absent when there's no human-readable label for the counterparty (e.g. a
  // real on-chain transfer with no matching saved contact) - callers fall
  // back to showing walletId instead.
  name?: string;
  // Icon/color selector only (existing list/detail screens key off the
  // literal 'received' - see RECEIVED_TYPE above). Use statusLabel for the
  // human-readable text shown alongside it; showing this raw would read as
  // the confusing literal word "received" for a wallet-deployed event.
  type: string;
  statusLabel: string;
  amount: string;
  status: string;
  icon: ImageSourcePropType;
  dateTime: string;
  // Milliseconds, for sorting.
  time: number;
  // Counterparty address (transfer) or eSIM-wallet address (price cap) -
  // shown/copyable when there's no resolved name.
  walletId?: string;
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** `walletAddress` is the user's own wallet, shown for the event that created it. */
export function walletActivityEntryToDisplayItem(
  entry: WalletActivityEntry,
  walletAddress?: string,
): WalletActivityDisplayItem {
  if (entry.type === 'SENT') {
    return {
      id: entry.txHash ?? entry.id,
      name: entry.label,
      type: 'sent',
      statusLabel: 'Sent',
      amount: entry.amount
        ? formatActivityAmount(entry.amount, entry.decimals, entry.symbol, undefined)
        : NO_VALUE,
      status: 'completed',
      icon: require('@/assets/images/wallet/sendImg.png'),
      dateTime: formatDateTime(entry.timestamp),
      time: entry.timestamp,
      walletId: entry.counterparty && checksumAddress(entry.counterparty),
    };
  }

  return {
    id: entry.id,
    name: 'Wallet created',
    type: 'setup',
    statusLabel: 'Setup',
    amount: '',
    walletId: walletAddress ? checksumAddress(walletAddress) : undefined,
    status: 'completed',
    icon: require('@/assets/images/wallet/wallet.png'),
    dateTime: formatDateTime(entry.timestamp),
    time: entry.timestamp,
  };
}

/** A decimal amount and its token, e.g. "10.00 USDC". Stablecoins get 2 decimals, everything else 6. */
export function formatTokenAmount(value: string, label: string): string {
  const places = STABLECOIN_SYMBOLS.has(label) ? 2 : 6;
  return `${truncateDecimals(value, places)} ${label}`.trim();
}

/** Puts the saved contact's name on every transfer to or from their address. */
export function withContactNames(
  items: WalletActivityDisplayItem[],
  contacts: { alias: string; walletAddress: string }[],
): WalletActivityDisplayItem[] {
  const names = new Map(contacts.map((c) => [c.walletAddress.trim().toLowerCase(), c.alias]));
  return items.map((item) => {
    const isTransfer = item.type === 'sent' || item.type === RECEIVED_TYPE;
    const name = isTransfer && item.walletId ? names.get(item.walletId.toLowerCase()) : undefined;
    return name ? { ...item, name } : item;
  });
}

function formatActivityAmount(
  amount: string,
  decimals: number | null | undefined,
  symbol: string | null | undefined,
  token: string | null | undefined,
): string {
  return formatTokenAmount(formatUnits(BigInt(amount), decimals ?? 18), symbol ?? shortenAddress(token ?? undefined));
}

/**
 * Maps a GET /account/activity entry (real on-chain transfer or eSIM-wallet
 * price-cap change) to the same display shape the local wallet-activity log
 * uses, so both can render through one set of list/detail screens.
 */
export function activityEntryToDisplayItem(entry: ActivityEntry): WalletActivityDisplayItem {
  const time = new Date(entry.time).getTime();
  const dateTime = formatDateTime(time);

  if (entry.type === 'PRICE_CAP') {
    const capLabel = entry.priceCapUSDCents && entry.priceCapUSDCents !== '0'
      ? `$${(Number(entry.priceCapUSDCents) / 100).toFixed(2)} cap`
      : 'Default cap';
    return {
      id: entry.txHash,
      type: 'price cap',
      statusLabel: 'Price cap',
      amount: capLabel,
      status: 'completed',
      icon: require('@/assets/images/wallet/incomplete.png'),
      dateTime,
      time,
      walletId: entry.eSIMWallet ? checksumAddress(entry.eSIMWallet) : undefined,
    };
  }

  const received = entry.direction === 'IN';
  const counterparty = received ? entry.from : entry.to;
  return {
    id: entry.txHash,
    type: received ? RECEIVED_TYPE : 'sent',
    statusLabel: received ? 'Received' : 'Sent',
    amount: entry.amount ? formatActivityAmount(entry.amount, entry.decimals, entry.symbol, entry.token) : NO_VALUE,
    status: 'completed',
    icon: received ? require('@/assets/images/wallet/recieveImg.png') : require('@/assets/images/wallet/sendImg.png'),
    dateTime,
    time,
    walletId: counterparty ? checksumAddress(counterparty) : undefined,
  };
}
