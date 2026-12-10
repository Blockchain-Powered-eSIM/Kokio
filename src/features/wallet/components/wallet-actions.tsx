import React from 'react';
import { Pressable, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';
import { WALLET_CARD_MARGIN, WALLET_ICON_CIRCLE, WALLET_ICON_SIZE } from '@/lib/constants/wallet';

const ACTION_GAP = 8;
// The inset still comes from a three-column grid, so content kept its place when the action row
// went from three buttons to two.
const INSET_COLUMNS = 3;

/**
 * Distance from a card's left edge to where the balance, tokens, transactions and contacts start.
 * Headings use the BASE badge's edge instead (px-6 / ml-6).
 */
export function contentInset(contentWidth: number): number {
  const column = (contentWidth - 2 * WALLET_CARD_MARGIN - (INSET_COLUMNS - 1) * ACTION_GAP) / INSET_COLUMNS;
  return (column - WALLET_ICON_SIZE) / 2;
}

function ActionButton({ label, icon, iconSize, background, onPress }: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconSize: number;
  background: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} className='flex-1' accessibilityRole="button" accessibilityLabel={label}>
      <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='flex-1 rounded-3xl py-5 justify-center items-center'>
        <View style={[WALLET_ICON_CIRCLE, { backgroundColor: background }]}>
          <Ionicons name={icon} size={iconSize} color='#fff' />
        </View>
        <ThemedText variant='sm' lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='text-white mt-2' bold>
          {label}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

/** Send and Receive, side by side under the wallet card, each half the width. */
export function WalletActions({ onSend, onReceive }: {
  onSend: () => void;
  onReceive: () => void;
}) {
  const colors = useColors();
  return (
    <View className='flex-1 flex-row mx-2' style={{ gap: ACTION_GAP }}>
      <ActionButton label='Send' icon='arrow-up' iconSize={20} background={colors.systemBlue} onPress={onSend} />
      <ActionButton label='Receive' icon='arrow-down' iconSize={20} background={colors.success} onPress={onReceive} />
    </View>
  );
}
