import { useCallback, useMemo } from 'react';
import { useKokio } from '@/hooks/use-kokio';
import { useWalletActivity } from './use-wallet-activity';
import { useAccountActivity } from './use-account-activity';
import {
  walletActivityEntryToDisplayItem,
  activityEntryToDisplayItem,
  withContactNames,
  type WalletActivityDisplayItem,
} from '../wallet-activity-display';

export interface UseWalletActivityFeedResult {
  entries:   WalletActivityDisplayItem[];
  isLoading: boolean;
  isError:   boolean;
  refetch:   () => Promise<unknown>;
}

/**
 * Merges the local log (WALLET_DEPLOYED, and SENT - logged the instant a
 * send confirms client-side, real data already in hand) with the
 * webhook-fed server activity feed (GET /account/activity - the only way
 * to learn about a RECEIVED transfer or a PRICE_CAP change, since this
 * device didn't originate those), newest first. A local SENT entry is
 * dropped once the backend's own record of that same transfer (matched by
 * txHash) shows up, so a send doesn't appear twice while cross-device/
 * reinstall history is simply whatever the backend has.
 *
 * Transfers to or from one of `contacts` carry that contact's name.
 */
export function useWalletActivityFeed(
  contacts: { alias: string; walletAddress: string }[],
): UseWalletActivityFeedResult {
  const { kokio } = useKokio();
  const walletAddress = kokio.deviceWalletAddress;
  const local  = useWalletActivity();
  const remote = useAccountActivity();

  const entries = useMemo(() => {
    const remoteTxHashes = new Set(remote.entries.map((e) => e.txHash));
    const localItems = local.entries
      .filter((e) => e.type !== 'SENT' || !e.txHash || !remoteTxHashes.has(e.txHash))
      .map((e) => walletActivityEntryToDisplayItem(e, walletAddress));
    const items = [...localItems, ...remote.entries.map(activityEntryToDisplayItem)].sort((a, b) => b.time - a.time);
    return withContactNames(items, contacts);
  }, [local.entries, remote.entries, contacts, walletAddress]);

  const refetchLocal = local.refetch;
  const refetchRemote = remote.refetch;
  const refetch = useCallback(() => Promise.all([refetchLocal(), refetchRemote()]), [refetchLocal, refetchRemote]);

  return {
    entries,
    isLoading: local.isLoading || remote.isLoading,
    isError:   remote.isError,
    refetch,
  };
}
