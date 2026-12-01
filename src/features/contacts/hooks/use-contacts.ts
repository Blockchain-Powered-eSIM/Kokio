import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { logger } from "@/lib/logger";
import { MAX_CONTACT_NAME_LENGTH } from "@/lib/constants/wallet";
import { CONTACT_IDS_KEY, contactKey } from "@/lib/storage/keys";
import { checksumAddress } from "@/features/wallet/address";
import type { WalletActivityDisplayItem } from "@/features/wallet/wallet-activity-display";
import { mergeContactHistory, type ContactTransaction } from "../contact-history";

export interface Contact {
  id: string;
  alias: string;
  walletAddress: string;
  /** One of ContactAvatar's AVATAR_PALETTE_KEYS, assigned once at creation. Optional because contacts created before this field existed won't have it. */
  avatarColorKey?: string;
  createdAt?: string;
  updatedAt?: string;
  transactions?: ContactTransaction[];
}

/** Why a contact cannot be saved under this name, or null when it can. */
export function contactNameError(alias: string): string | null {
  const { length } = alias.trim();
  if (length === 0) return "Please enter a name for this contact";
  if (length > MAX_CONTACT_NAME_LENGTH) return `Names can have at most ${MAX_CONTACT_NAME_LENGTH} characters`;
  return null;
}

/**
 * Which uniqueness rule a new/edited contact would violate against the
 * existing list, if any. Alias and address are compared case-insensitively
 * and trimmed, since two addresses differing only in case are the same
 * address, and "Bob"/"bob " shouldn't both be allowed either.
 */
export function findContactConflict(
  contacts: Contact[],
  { alias, walletAddress, excludeId }: { alias: string; walletAddress: string; excludeId?: string }
): 'alias' | 'address' | null {
  const normalizedAlias = alias.trim().toLowerCase();
  const normalizedAddress = walletAddress.trim().toLowerCase();
  for (const c of contacts) {
    if (c.id === excludeId) continue;
    if (c.alias.trim().toLowerCase() === normalizedAlias) return 'alias';
    if (c.walletAddress.trim().toLowerCase() === normalizedAddress) return 'address';
  }
  return null;
}

/** Alphabetical by name, ignoring case and accents. */
export function sortContactsByName(contacts: Contact[]): Contact[] {
  return [...contacts].sort((a, b) => a.alias.localeCompare(b.alias, undefined, { sensitivity: 'base' }));
}

/** The contacts last sent to or received from first, then the rest by when they were added. */
export function sortContactsByRecentUse(contacts: Contact[], activity: WalletActivityDisplayItem[]): Contact[] {
  const lastUsed = (contact: Contact) =>
    mergeContactHistory(activity, contact.transactions ?? [], contact)[0]?.time ?? 0;
  const added = (contact: Contact) => (contact.createdAt ? new Date(contact.createdAt).getTime() : 0);
  return contacts
    .map((contact) => ({ contact, used: lastUsed(contact), added: added(contact) }))
    .sort((a, b) => b.used - a.used || b.added - a.added)
    .map(({ contact }) => contact);
}

/**
 * Contacts are AsyncStorage-backed (no real backend) — a `contactIds` index
 * array plus one `contact_${id}` blob per contact. Refetches on every screen
 * focus since contacts can be added/edited from other screens in this stack.
 */
export function useContacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);

  const refetch = useCallback(async () => {
    try {
      const contactIdsJson = await AsyncStorage.getItem(CONTACT_IDS_KEY);
      const contactIds: string[] = contactIdsJson ? JSON.parse(contactIdsJson) : [];

      const contactsArray = await Promise.all(
        contactIds.map(async (contactId) => {
          const contactJson = await AsyncStorage.getItem(contactKey(contactId));
          return contactJson ? (JSON.parse(contactJson) as Contact) : null;
        })
      );

      setContacts(
        sortContactsByName(
          contactsArray
            .filter((c): c is Contact => c !== null)
            // Contacts saved by older versions may not be checksummed.
            .map((c) => ({ ...c, walletAddress: checksumAddress(c.walletAddress.trim()) })),
        ),
      );
    } catch (error) {
      logger.error('CONTACTS_FETCH_FAILED', { error });
      setContacts([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  return { contacts, refetch };
}
