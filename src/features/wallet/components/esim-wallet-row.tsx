import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedText } from '@/components/themed-text';
import CountryFlag, { type CoverageType } from '@/components/ui/country-flag';
import { esimDisplayName, esimDocToDisplayItem } from '@/features/esim/esim-display';
import { useColors } from '@/hooks/use-colors';
import type { ESimDocument } from '@/lib/api/bff/esim';

/** An eSIM's wallet. One that is still being set up has no address yet, so it can't be opened. */
export function EsimWalletRow({ doc }: { doc: ESimDocument }) {
  const colors = useColors();
  const router = useRouter();
  const display = esimDocToDisplayItem(doc);
  const name = esimDisplayName(doc);
  const { esimId } = doc;

  return (
    <Pressable
      disabled={!esimId}
      onPress={() => router.push({ pathname: '/(tabs)/(wallet)/esim-wallet', params: { esimId, name } })}
      style={[
        styles.row,
        { backgroundColor: colors.card, borderColor: colors.mutedForeground },
        !esimId && styles.pending,
      ]}
      accessibilityRole="button"
    >
      <CountryFlag
        size={28}
        flagUrl={display.serviceRegionFlag ?? ''}
        coverageType={display.coverageType as CoverageType}
        serviceRegionName={display.serviceRegionName}
      />
      <View style={styles.text}>
        <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} bold numberOfLines={1}>
          {name}
        </ThemedText>
        {!esimId && (
          <ThemedText style={{ color: colors.cardForeground, fontSize: 12.5 }}>Setting up wallet…</ThemedText>
        )}
      </View>
      {esimId
        ? <Ionicons name='chevron-forward' size={19} color={colors.cardForeground} />
        : <ActivityIndicator size="small" color={colors.cardForeground} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1 },
  pending: { opacity: 0.7 },
  text: { flex: 1 },
});
