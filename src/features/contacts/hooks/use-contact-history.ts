import { useMemo } from 'react';
import { useWalletActivityFeed } from '@/features/wallet/hooks/use-wallet-activity-feed';
import type { WalletActivityDisplayItem } from '@/features/wallet/wallet-activity-display';
import { mergeContactHistory } from '../contact-history';
import { useContacts } from './use-contacts';

/** Every transfer sent to or received from one saved contact, newest first. */
export function useContactHistory(contactId: string): WalletActivityDisplayItem[] {
  const { contacts } = useContacts();
  const { entries } = useWalletActivityFeed(contacts);

  return useMemo(() => {
    const contact = contacts.find((c) => c.id === contactId);
    return contact ? mergeContactHistory(entries, contact.transactions ?? [], contact) : [];
  }, [contacts, contactId, entries]);
}
