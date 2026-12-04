import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColors } from '@/hooks/use-colors';
import { isEsimWalletPending } from '@/features/esim/esim-display';
import type { ESimDocument } from '@/lib/api/bff/esim';
import { EsimWalletRow } from './esim-wallet-row';

const ESIM_WALLETS_PREVIEW_COUNT = 5;

/** The wallets that belong to each owned eSIM, newest first. */
export function EsimWalletsCard({ esimWallets }: { esimWallets: ESimDocument[] }) {
  const colors = useColors();
  const router = useRouter();
  const settingUpCount = esimWallets.filter(isEsimWalletPending).length;
  return (
    <View className='mx-2 mt-5'>
      <ThemedView lightColor={colors.card} darkColor={colors.card} className='py-3 px-6 rounded-3xl'>
        <View className='flex-row justify-between items-center'>
          <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground}>eSIM wallets</ThemedText>
          {esimWallets.length > ESIM_WALLETS_PREVIEW_COUNT && (
            <Pressable onPress={() => router.push('/(tabs)/(wallet)/esim-wallets')} hitSlop={10} accessibilityRole="button">
              <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground}>See all</ThemedText>
            </Pressable>
          )}
        </View>
        <ThemedText style={{ color: colors.cardForeground, fontSize: 12.5, marginTop: 4, marginBottom: 12 }}>
          {esimWallets.length - settingUpCount} active{settingUpCount > 0 ? ` · ${settingUpCount} setting up` : ''}. Each eSIM has its own wallet, owned by this Kokio wallet.
        </ThemedText>
        <View style={{ gap: 10 }}>
          {esimWallets.slice(0, ESIM_WALLETS_PREVIEW_COUNT).map((doc) => (
            <EsimWalletRow key={doc.eSimRef} doc={doc} />
          ))}
        </View>
      </ThemedView>
    </View>
  );
}
