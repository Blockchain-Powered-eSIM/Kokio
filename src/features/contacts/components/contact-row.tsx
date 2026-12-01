import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedText } from '@/components/themed-text';
import { shortenAddress } from '@/features/wallet/address';
import { openAddressInExplorer } from '@/features/wallet/explorer-links';
import { useColors } from '@/hooks/use-colors';
import type { Contact } from '../hooks/use-contacts';
import { ContactAvatar } from './contact-avatar';

const AVATAR_SIZE = 46;

interface ContactRowProps {
  contact: Contact;
  onPress: () => void;
  onOpenHistory: () => void;
}

export function ContactRow({ contact, onPress, onOpenHistory }: ContactRowProps) {
  const colors = useColors();

  return (
    <View style={styles.row}>
      <Pressable
        onPress={onPress}
        style={styles.details}
        accessibilityRole="button"
        accessibilityLabel={contact.alias}
      >
        <ContactAvatar seed={contact.id} colorKey={contact.avatarColorKey} alias={contact.alias} size={AVATAR_SIZE} />
        <View style={styles.text}>
          <ThemedText lightColor="#000000" bold numberOfLines={1}>{contact.alias}</ThemedText>
          <ThemedText lightColor="#000000" darkColor={colors.foreground} style={styles.address} numberOfLines={1}>
            {shortenAddress(contact.walletAddress)}
          </ThemedText>
        </View>
      </Pressable>
      <Pressable
        onPress={() => openAddressInExplorer(contact.walletAddress)}
        style={styles.action}
        accessibilityRole="link"
        accessibilityLabel={`View ${contact.alias}'s address in the block explorer`}
      >
        <Ionicons name="open-outline" size={20} color={colors.text} />
      </Pressable>
      <Pressable
        onPress={onOpenHistory}
        style={styles.action}
        accessibilityRole="button"
        accessibilityLabel={`Transactions with ${contact.alias}`}
      >
        <Ionicons name="chevron-forward" size={20} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  details: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingLeft: 16 },
  text: { flex: 1 },
  address: { fontSize: 12.5, marginTop: 2 },
  action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
