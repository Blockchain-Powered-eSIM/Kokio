import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';
import { WALLET_ICON_CIRCLE, WALLET_ICON_SIZE } from '@/lib/constants/wallet';
import { ContactAvatar } from '@/features/contacts/components/contact-avatar';
import type { Contact } from '@/features/contacts/hooks/use-contacts';
import { slotRowPadding } from './token-grid';

// "Add new" plus the three most recent contacts.
export const CONTACT_SLOTS = 4;

/** "Add new" and the most recently used contacts; the heading opens the full Contacts screen. */
export function ContactsCard({ hasContacts, recentContacts, cardWidth, inset }: {
  hasContacts: boolean;
  /** At most CONTACT_SLOTS - 1, most recently used first. */
  recentContacts: Contact[];
  cardWidth: number;
  inset: number;
}) {
  const colors = useColors();
  const router = useRouter();
  return (
    <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='flex-1 mx-2 py-3 rounded-3xl mt-5'>
      <Pressable onPress={() => router.push('/(tabs)/(wallet)/(contacts)')}>
        <View className='flex-row justify-between'>
          <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='ml-6'>Contacts</ThemedText>
          {hasContacts &&
            <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='mr-5'>See all</ThemedText>}
        </View>
      </Pressable>
      <View
        className='flex-row mt-5 mb-3'
        style={{ paddingHorizontal: slotRowPadding(cardWidth, inset, WALLET_ICON_SIZE, CONTACT_SLOTS) }}
      >
        {/* Add contact is always the first item in this list. */}
        <Pressable onPress={() => router.push('/(tabs)/(wallet)/(contacts)/add-contact')} className='flex-1 items-center'>
          <View className='flex-col items-center'>
            <View style={[WALLET_ICON_CIRCLE, { backgroundColor: colors.warning }]}>
              {/* Same share of the circle as before (30 × 26 in 53). */}
              <Image
                source={require('@/assets/images/wallet/add_contact.png')}
                style={{ width: WALLET_ICON_SIZE * 0.57, height: WALLET_ICON_SIZE * 0.49 }}
              />
            </View>
            <View className='flex-col items-start mt-3'>
              <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground}>Add new</ThemedText>
            </View>
          </View>
        </Pressable>
        {recentContacts.map((person) => (
          <Pressable
            key={person.id}
            onPress={() => router.push({ pathname: '/(tabs)/(wallet)/(contacts)/contact-details', params: { id: person.id, alias: person.alias, avatarColorKey: person.avatarColorKey, walletAddress: person.walletAddress } })}
            className='flex-1 items-center'
          >
            <View className='flex-col items-center'>
              <ContactAvatar seed={person.id} colorKey={person.avatarColorKey} alias={person.alias} size={WALLET_ICON_SIZE} />
              <View className='flex-col items-start mt-3'>
                <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} numberOfLines={1} style={{ maxWidth: 72 }}>{person.alias}</ThemedText>
              </View>
            </View>
          </Pressable>
        ))}
        {/* Empty slots keep each contact in the same place however many there are. */}
        {Array.from({ length: CONTACT_SLOTS - 1 - recentContacts.length }, (_, i) => <View key={i} className='flex-1' />)}
      </View>
    </ThemedView>
  );
}
