import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import Ionicons from '@expo/vector-icons/Ionicons';

import { ThemedText } from '@/components/themed-text';
import { HeaderIconButton } from '@/components/navigation/stack-header';
import { ServiceStatusBadge } from '@/components/service-status/service-status-badge';
import { useColors } from '@/hooks/use-colors';
import { useKokio } from '@/hooks/use-kokio';
import { useWalletViewMode } from '../hooks/use-wallet-view-mode';

/**
 * In basic mode, three dots open the menu; in advanced mode the button switches straight back to basic.
 * Shows nothing before the wallet exists, when the page has only the setup cards.
 */
export function WalletMenuButton() {
  const { mode, setMode, openMenu } = useWalletViewMode();
  const { kokio } = useKokio();
  if (!kokio.userWallet) return null;
  return mode === 'basic' ? (
    <HeaderIconButton icon='ellipsis-horizontal' onPress={openMenu} accessibilityLabel='More wallet options' />
  ) : (
    <HeaderIconButton icon='layers-outline' onPress={() => setMode('basic')} accessibilityLabel='Simple view' />
  );
}

/** The menu button with the service badge after it, for the native iOS bar, which draws one glass shape around both. */
export function WalletHeaderRight() {
  return (
    <View style={styles.headerRow}>
      <WalletMenuButton />
      <ServiceStatusBadge />
    </View>
  );
}

function MenuRow({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} style={styles.row} accessibilityRole='button'>
      <Ionicons name={icon} size={22} color={colors.text} />
      <ThemedText style={styles.rowLabel}>{label}</ThemedText>
      <Ionicons name='chevron-forward' size={19} color={colors.text} />
    </Pressable>
  );
}

/** The sections basic mode leaves out, plus the switch to show them all on the page. */
export function WalletMenuSheet({ hasEsimWallets }: { hasEsimWallets: boolean }) {
  const colors = useColors();
  const router = useRouter();
  const { mode, isMenuOpen, setMode, closeMenu } = useWalletViewMode();
  const ref = useRef<BottomSheet>(null);

  useEffect(() => {
    if (isMenuOpen) ref.current?.snapToIndex(0);
    else ref.current?.close();
  }, [isMenuOpen]);

  const go = (href: Href) => {
    closeMenu();
    router.push(href);
  };

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      enableDynamicSizing
      enablePanDownToClose
      onClose={closeMenu}
      backgroundStyle={{ backgroundColor: colors.sheetBackground }}
      backdropComponent={(props) => (
        <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.5} />
      )}
    >
      <BottomSheetView style={styles.content}>
        <MenuRow icon='cash-outline' label='Tokens' onPress={() => go('/(tabs)/(wallet)/tokens')} />
        <MenuRow icon='people-outline' label='Contacts' onPress={() => go('/(tabs)/(wallet)/(contacts)')} />
        {hasEsimWallets && (
          <MenuRow icon='wallet-outline' label='eSIM wallets' onPress={() => go('/(tabs)/(wallet)/esim-wallets')} />
        )}
        <View style={[styles.row, styles.switchRow, { borderTopColor: colors.border }]}>
          <Ionicons name='albums-outline' size={22} color={colors.text} />
          <View style={styles.rowLabel}>
            <ThemedText>Advanced mode</ThemedText>
            <ThemedText variant='sm'>Show every section on the Wallet page</ThemedText>
          </View>
          <Switch
            value={mode === 'advanced'}
            onValueChange={(on) => setMode(on ? 'advanced' : 'basic')}
            accessibilityLabel='Advanced mode'
          />
        </View>
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 14 },
  rowLabel: { flex: 1 },
  switchRow: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 8 },
});
