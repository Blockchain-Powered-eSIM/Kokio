import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';
import { isEsimWalletPending } from '@/features/esim/esim-display';
import type { ESimDocument } from '@/lib/api/bff/esim';
import { EsimWalletRow } from './esim-wallet-row';

const ESIM_WALLETS_PREVIEW_COUNT = 5;

/** The wallets that belong to each owned eSIM, newest first. Laid out like the Transactions card. */
export function EsimWalletsCard({ esimWallets, inset }: { esimWallets: ESimDocument[]; inset: number }) {
  const colors = useColors();
  const router = useRouter();
  const settingUpCount = esimWallets.filter(isEsimWalletPending).length;
  return (
    <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='flex-1 mx-2 py-3 rounded-3xl mt-5'>
      <View className='flex-row justify-between items-center'>
        <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='ml-6'>eSIM wallets</ThemedText>
        {esimWallets.length > ESIM_WALLETS_PREVIEW_COUNT && (
          <Pressable onPress={() => router.push('/(tabs)/(wallet)/esim-wallets')} hitSlop={10} accessibilityRole="button">
            <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='mr-5'>See all</ThemedText>
          </Pressable>
        )}
      </View>
      {/* The description belongs to the heading, so it starts on the heading's line. */}
      <ThemedText className='ml-6 mr-6' style={{ color: colors.cardForeground, fontSize: 12.5, marginTop: 4 }}>
        {esimWallets.length - settingUpCount} active{settingUpCount > 0 ? ` · ${settingUpCount} setting up` : ''}. Each eSIM has its own wallet, owned by this Kokio wallet.
      </ThemedText>
      <View className='gap-y-6 mt-5 mb-3'>
        {esimWallets.slice(0, ESIM_WALLETS_PREVIEW_COUNT).map((doc) => (
          <EsimWalletRow key={doc.eSimRef} doc={doc} inset={inset} />
        ))}
      </View>
    </ThemedView>
  );
}
