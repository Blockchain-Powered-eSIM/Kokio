import { formatDateTime, formatTokenAmount, type WalletActivityDisplayItem } from '@/features/wallet/wallet-activity-display';

/** A send saved on the contact it went to. */
export interface ContactTransaction {
  id: string;
  dateTime: string;
  /** Amount and token as typed, e.g. "10 USDC". */
  amount: string;
  tokenAmount: string;
  name?: string;
  status: 'pending' | 'completed';
  type: 'sent' | 'received';
}

function formatSavedAmount(saved: string): string {
  const [value, symbol] = saved.split(' ');
  return symbol ? formatTokenAmount(value, symbol) : saved;
}

function toDisplayItem(tx: ContactTransaction, alias: string, walletId: string): WalletActivityDisplayItem {
  const received = tx.type === 'received';
  const time = new Date(tx.dateTime).getTime();
  return {
    id: tx.id,
    name: alias,
    type: tx.type,
    statusLabel: received ? 'Received' : 'Sent',
    amount: formatSavedAmount(tx.amount),
    status: tx.status,
    icon: received ? require('@/assets/images/wallet/recieveImg.png') : require('@/assets/images/wallet/sendImg.png'),
    dateTime: formatDateTime(time),
    time,
    walletId,
  };
}

/**
 * Every transfer between the user and a contact, newest first: the wallet's activity with their address,
 * plus the sends saved on the contact, which go back further than the activity does. A send in both
 * appears once.
 */
export function mergeContactHistory(
  activity: WalletActivityDisplayItem[],
  saved: ContactTransaction[],
  contact: { alias: string; walletAddress: string },
): WalletActivityDisplayItem[] {
  const address = contact.walletAddress.trim().toLowerCase();
  const transfers = activity.filter(
    (item) => (item.type === 'sent' || item.type === 'received') && item.walletId?.toLowerCase() === address,
  );
  const knownIds = new Set(transfers.map((item) => item.id.toLowerCase()));
  const savedOnly = saved
    .filter((tx) => !knownIds.has(tx.id.toLowerCase()))
    .map((tx) => toDisplayItem(tx, contact.alias, contact.walletAddress));
  return [...transfers, ...savedOnly].sort((a, b) => b.time - a.time);
}
