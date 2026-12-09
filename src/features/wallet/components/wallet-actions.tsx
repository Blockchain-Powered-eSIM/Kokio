import React from 'react';
import { Pressable, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';
import { WALLET_CARD_MARGIN, WALLET_ICON_CIRCLE, WALLET_ICON_SIZE } from '@/lib/constants/wallet';

// Three equal columns with a round icon centred in each.
const ACTION_GAP = 8;

/**
 * Distance from a card's left edge to where the Send icon starts. The balance, tokens, transactions
 * and contacts all start there; headings use the BASE badge's edge instead (px-6 / ml-6).
 */
export function contentInset(contentWidth: number): number {
  const column = (contentWidth - 2 * WALLET_CARD_MARGIN - 2 * ACTION_GAP) / 3;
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

/** Send / Receive / Deposit, under the wallet card. */
export function WalletActions({ onSend, onReceive, onDeposit }: {
  onSend: () => void;
  onReceive: () => void;
  onDeposit: () => void;
}) {
  const colors = useColors();
  return (
    <View className='flex-1 flex-row mx-2' style={{ gap: ACTION_GAP }}>
      <ActionButton label='Send' icon='arrow-up' iconSize={20} background={colors.warning} onPress={onSend} />
      <ActionButton label='Receive' icon='arrow-down' iconSize={20} background={colors.success} onPress={onReceive} />
      <ActionButton label='Deposit' icon='add-circle-outline' iconSize={22} background={colors.systemBlue} onPress={onDeposit} />
    </View>
  );
}
