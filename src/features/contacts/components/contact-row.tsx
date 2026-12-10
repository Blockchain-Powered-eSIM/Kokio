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
  isSelecting: boolean;
  isSelected: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onOpenHistory: () => void;
}

export function ContactRow({
  contact, isSelecting, isSelected, onPress, onLongPress, onOpenHistory,
}: ContactRowProps) {
  const colors = useColors();

  return (
    <View style={styles.row}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.details}
        accessibilityRole={isSelecting ? 'checkbox' : 'button'}
        accessibilityState={isSelecting ? { checked: isSelected } : undefined}
        accessibilityLabel={contact.alias}
        accessibilityHint={isSelecting ? undefined : 'Long press to select'}
      >
        {isSelected ? (
          <View style={[styles.check, { backgroundColor: colors.ctaBackground }]}>
            <Ionicons name="checkmark" size={26} color={colors.ctaForeground} />
          </View>
        ) : (
          <ContactAvatar seed={contact.id} colorKey={contact.avatarColorKey} alias={contact.alias} size={AVATAR_SIZE} />
        )}
        <View style={styles.text}>
          <ThemedText lightColor={colors.text} bold numberOfLines={1}>{contact.alias}</ThemedText>
          <ThemedText lightColor={colors.text} darkColor={colors.foreground} style={styles.address} numberOfLines={1}>
            {shortenAddress(contact.walletAddress)}
          </ThemedText>
        </View>
      </Pressable>
      <Pressable
        onPress={() => openAddressInExplorer(contact.walletAddress)}
        disabled={isSelecting}
        style={[styles.action, isSelecting && styles.hidden]}
        accessibilityRole="link"
        accessibilityLabel={`View ${contact.alias}'s address in the block explorer`}
      >
        <Ionicons name="open-outline" size={20} color={colors.text} />
      </Pressable>
      <Pressable
        onPress={onOpenHistory}
        disabled={isSelecting}
        style={[styles.action, isSelecting && styles.hidden]}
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
  // Keeps its space so the row does not shift when selecting starts.
  hidden: { opacity: 0 },
  check: {
    width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center', justifyContent: 'center',
  },
});
