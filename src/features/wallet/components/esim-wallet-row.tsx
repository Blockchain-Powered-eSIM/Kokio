import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedText } from '@/components/themed-text';
import CountryFlag, { type CoverageType } from '@/components/ui/country-flag';
import { esimDisplayName, esimDocToDisplayItem } from '@/features/esim/esim-display';
import { useColors } from '@/hooks/use-colors';
import { WALLET_ICON_SIZE } from '@/lib/constants/wallet';
import type { ESimDocument } from '@/lib/api/bff/esim';

// Flags are drawn 1.7 times as wide as they are tall; centring that in a circle keeps the middle of the flag.
const FLAG_ASPECT = 1.7;
// Same side margin as a transaction row.
const DEFAULT_INSET = 17.5;

/** An eSIM's wallet. One that is still being set up has no address yet, so it can't be opened. */
export function EsimWalletRow({ doc, inset = DEFAULT_INSET }: { doc: ESimDocument; inset?: number }) {
  const colors = useColors();
  const router = useRouter();
  const display = esimDocToDisplayItem(doc);
  const name = esimDisplayName(doc);
  const { esimId } = doc;

  return (
    <Pressable
      disabled={!esimId}
      onPress={() => router.push({ pathname: '/(tabs)/(wallet)/esim-wallet', params: { esimId, name } })}
      style={[styles.row, { marginHorizontal: inset }, !esimId && styles.pending]}
      accessibilityRole="button"
    >
      <View style={styles.flagCircle}>
        <View style={styles.flag}>
          <CountryFlag
            size={WALLET_ICON_SIZE}
            flagUrl={display.serviceRegionFlag ?? ''}
            coverageType={display.coverageType as CoverageType}
            serviceRegionName={display.serviceRegionName}
          />
        </View>
      </View>
      <View style={styles.text}>
        <ThemedText variant="xl" lightColor={colors.cardForeground} darkColor={colors.cardForeground} numberOfLines={1}>
          {name}
        </ThemedText>
        {!esimId && (
          <ThemedText variant="sm" style={{ color: colors.cardForeground }}>Setting up wallet…</ThemedText>
        )}
      </View>
      {esimId
        ? <Ionicons name='chevron-forward' size={19} color={colors.cardForeground} />
        : <ActivityIndicator size="small" color={colors.cardForeground} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  pending: { opacity: 0.7 },
  flagCircle: {
    width: WALLET_ICON_SIZE,
    height: WALLET_ICON_SIZE,
    borderRadius: WALLET_ICON_SIZE / 2,
    overflow: 'hidden',
  },
  flag: { marginLeft: -(WALLET_ICON_SIZE * (FLAG_ASPECT - 1)) / 2 },
  // Same spacing as a transaction row.
  text: { flex: 1, marginLeft: 10.5, marginRight: 12 },
});
