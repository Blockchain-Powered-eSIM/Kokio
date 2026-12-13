import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';
import { WALLET_ICON_SIZE } from '@/lib/constants/wallet';
import { TokenGrid } from './token-grid';
import type { WalletToken } from '../hooks/use-wallet-tokens';

/** The wallet's main tokens; tapping the card opens the full Tokens screen. */
export function TokensCard({ gridTokens, hasTokens, cardWidth, inset }: {
  gridTokens: WalletToken[];
  hasTokens: boolean;
  cardWidth: number;
  inset: number;
}) {
  const colors = useColors();
  const router = useRouter();
  return (
    <Pressable className='flex-1' onPress={() => router.push('/(tabs)/(wallet)/tokens')}>
      <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='flex-1 mx-2 py-3 rounded-3xl mt-5'>
        <View className='flex-row justify-between'>
          <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='ml-6'>Tokens</ThemedText>
          {hasTokens &&
            <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='mr-5'>See all</ThemedText>}
        </View>
        <TokenGrid tokens={gridTokens} width={cardWidth} iconInset={inset} iconSize={WALLET_ICON_SIZE} />
      </ThemedView>
    </Pressable>
  );
}
