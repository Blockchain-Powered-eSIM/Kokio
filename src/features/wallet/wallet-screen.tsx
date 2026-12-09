import React, { useRef, useCallback } from 'react';
import { View, ScrollView, RefreshControl, Pressable, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { useRouter } from 'expo-router';
import { useColors } from "@/hooks/use-colors";
import { cardBorderStyle } from "@/components/ui/card";
import { useTheme } from '@/providers/theme-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import BottomSheet from '@gorhom/bottom-sheet';

import { WalletHeroCard } from './components/wallet-hero-card';
import { WalletActions, contentInset } from './components/wallet-actions';
import { TokensCard } from './components/tokens-card';
import { TransactionsCard } from './components/transactions-card';
import { CONTACT_SLOTS, ContactsCard } from './components/contacts-card';
import { EsimWalletsCard } from './components/esim-wallets-card';
import { WalletMenuSheet } from './components/wallet-menu-sheet';
import { useWalletViewMode } from './hooks/use-wallet-view-mode';
import { ReceiveSheet } from './components/receive-sheet';
import { DepositSheet } from './components/deposit-sheet';
import { useKokio } from '@/hooks/use-kokio';
import { useEsims } from '@/features/esim/hooks/use-esims';
import { selectGridTokens, useWalletTokens } from './hooks/use-wallet-tokens';
import { useCustomTokens } from './hooks/use-custom-tokens';
import { sortContactsByRecentUse, useContacts } from '@/features/contacts/hooks/use-contacts';
import { useWalletActivityFeed } from './hooks/use-wallet-activity-feed';
import { selectEsimWallets } from '@/features/esim/esim-display';
import { useCooldownRefresh } from '@/hooks/use-cooldown-refresh';
import { useContentWidth } from '@/hooks/use-content-width';
import { logger } from '@/lib/logger';
import { setPreferredCheckoutPaymentMethod } from '@/features/checkout/checkout-intent';
import { RADIO_KEYS } from '@/lib/constants/app';
import { WALLET_CARD_MARGIN } from '@/lib/constants/wallet';

const HIDDEN_COST_BLOG_URL = 'https://kokio.app/blogs/where-your-sim-data-goes';

// Count of most recent wallet-activity entries the compact preview card shows before "See all" is needed
const TRANSACTIONS_PREVIEW_COUNT = 3;
// The gap left under the last card, the same as the gap between cards.
const SECTION_GAP = 20;

const WALLET_BENEFITS: { icon: keyof typeof Ionicons.glyphMap; title: string; description: string }[] = [
  { icon: 'wallet-outline', title: 'Pay in stablecoins (USDC and more)', description: 'No card fees, no foreign markup, no surprise declines' },
  { icon: 'wifi-outline', title: 'Top up without the card', description: 'No card details to type again' },
  { icon: 'shield-checkmark-outline', title: 'Own it', description: 'Funds stay on this phone' },
  { icon: 'arrow-up-circle-outline', title: 'Move leftover balance', description: 'Send unused balance to anyone' },
];

const WalletPage = () => {
  const colors = useColors();
  const { isDark } = useTheme();
  // walletAccent is teal in light mode (fine on a white card) but yellow in
  // dark mode, which now matches the card's own yellow background exactly -
  // an icon/border/chip in that color would be invisible. Fall back to
  // cardForeground (black) for on-card accents specifically in dark mode only.
  const accentOnCardColor = isDark ? colors.cardForeground : colors.walletAccent;
  const router = useRouter();
  const contentWidth = useContentWidth();
  const cardWidth = contentWidth - 2 * WALLET_CARD_MARGIN;
  const inset = contentInset(contentWidth);
  const { kokio } = useKokio();
  const { esims } = useEsims();
  const { contacts } = useContacts();
  const { entries: walletActivityEntries, refetch: refetchActivity } = useWalletActivityFeed(contacts);
  const transactions = walletActivityEntries.slice(0, TRANSACTIONS_PREVIEW_COUNT);
  const { tokens: customTokens } = useCustomTokens();
  const { tokens, totalUsd: deviceBalance, isLoading: isDeviceBalanceLoading, refetch: refetchDeviceBalance } = useWalletTokens(kokio.deviceWalletAddress, customTokens);
  const refreshWallet = useCallback(
    () => Promise.all([refetchDeviceBalance(), refetchActivity()]),
    [refetchDeviceBalance, refetchActivity],
  );
  const { refreshing, onRefresh } = useCooldownRefresh(refreshWallet);
  const gridTokens = selectGridTokens(tokens, new Set(customTokens.map((t) => t.address.toLowerCase())));

  const receiveSheetRef = useRef<BottomSheet>(null);
  const depositSheetRef = useRef<BottomSheet>(null);

  const handleOpenHiddenCostBlog = useCallback(async () => {
    try {
      await Linking.openURL(HIDDEN_COST_BLOG_URL);
    } catch (error) {
      logger.error('BROWSER_OPEN_FAILED', { error });
    }
  }, []);

  const acct: 'fiat' | 'device' | 'esim' = !kokio.userWallet ? 'fiat' : esims.length > 0 ? 'esim' : 'device';

  const recentContacts = sortContactsByRecentUse(contacts, walletActivityEntries).slice(0, CONTACT_SLOTS - 1);
  const esimWallets = selectEsimWallets(esims);
  const { mode, balanceHidden, toggleBalanceHidden } = useWalletViewMode();
  const isAdvanced = mode === 'advanced';

  if (acct === 'fiat') {
    return (
      <ThemedView className='flex-1 h-full w-full bg-black'>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <ThemedView darkColor={colors.card} lightColor={colors.card} style={[cardBorderStyle(colors), { borderRadius: 21, padding: 18 }]}>
            <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} bold variant='xl'>What a Kokio wallet adds</ThemedText>
            <ThemedText
              lightColor={colors.cardForeground}
              darkColor={colors.cardForeground}
              style={{ marginTop: 6, marginBottom: 16, lineHeight: 20 }}
            >
              Paying by card works fine. Here&apos;s what changes with a wallet.
            </ThemedText>
            {WALLET_BENEFITS.map((m) => (
              <View key={m.title} style={{ flexDirection: 'row', gap: 12, marginBottom: 14, alignItems: 'flex-start' }}>
                <View style={{ width: 34, height: 34, borderRadius: 14, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={m.icon} size={17} color={colors.mutedForeground} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} bold>{m.title}</ThemedText>
                  <ThemedText style={{ color: colors.cardForeground, fontSize: 12.5, marginTop: 2 }}>{m.description}</ThemedText>
                </View>
              </View>
            ))}
            <TouchableOpacity
              onPress={handleOpenHiddenCostBlog}
              accessibilityRole="link"
              accessibilityLabel="Why not just a card? The hidden cost of paying by card"
              style={{ marginTop: 4 }}
            >
              <ThemedText style={{ color: colors.cardForeground, fontSize: 12.5 }}>
                Why not just a card?
              </ThemedText>
              <ThemedText style={{ color: colors.cardForeground, fontSize: 12.5, textDecorationLine: 'underline', fontWeight: '700', marginTop: 2 }}>
                The hidden cost of freedom of connectivity →
              </ThemedText>
            </TouchableOpacity>
          </ThemedView>

          <ThemedView
            darkColor={colors.card}
            lightColor={colors.card}
            style={{
              borderRadius: 21,
              padding: 18,
              marginTop: 16,
              borderWidth: 1.5,
              borderColor: accentOnCardColor,
            }}
          >
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Ionicons
                name={kokio.isWalletDeploying ? 'time-outline' : kokio.walletDeploymentError ? 'alert-circle-outline' : 'finger-print-outline'}
                size={22}
                color={kokio.walletDeploymentError && !kokio.isWalletDeploying ? colors.destructive : accentOnCardColor}
              />
              <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} bold variant='xl'>
                {kokio.isWalletDeploying
                  ? 'Setting up the Kokio wallet'
                  : kokio.walletDeploymentError
                    ? "Wallet setup didn't finish"
                    : 'Add a Kokio wallet'}
              </ThemedText>
            </View>
            <ThemedText style={{ color: colors.cardForeground, marginTop: 7, marginBottom: 14, lineHeight: 20 }}>
              {kokio.isWalletDeploying
                ? 'This can take a few minutes. Purchases are restricted at the moment, feel free to explore plans.'
                : kokio.walletDeploymentError
                  ? kokio.walletDeploymentError
                  : 'Optional, do this anytime, setup in a second and the card keeps working.'}
            </ThemedText>
            {kokio.isWalletDeploying ? (
              <ActivityIndicator color={accentOnCardColor} style={{ marginTop: 4 }} />
            ) : (
              <Button
                size="medium"
                onCard
                onPress={() => router.push('/(tabs)/(wallet)/create-wallet')}
                accessibilityLabel={kokio.walletDeploymentError ? "Try creating wallet again" : "Create wallet"}
                style={{ marginTop: 16 }}
              >
                {kokio.walletDeploymentError ? 'Try again' : 'Create wallet'}
              </Button>
            )}
          </ThemedView>
        </ScrollView>
      </ThemedView>
    );
  }

  return (
    <ThemedView className='flex-1 h-full w-full bg-black'>
      <ScrollView
        className='flex-1'
        contentContainerStyle={{ paddingBottom: SECTION_GAP }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
      >
        <View className='flex-1 mx-2 mb-2'>
          <WalletHeroCard
            address={kokio.deviceWalletAddress}
            balance={deviceBalance}
            isBalanceLoading={isDeviceBalanceLoading}
            balanceInset={inset}
            balanceHidden={balanceHidden}
            onToggleBalanceHidden={toggleBalanceHidden}
          />
        </View>
        <WalletActions
          onSend={() => router.push('/(tabs)/(wallet)/(contacts)/send-to-contact')}
          onReceive={() => receiveSheetRef.current?.snapToIndex(0)}
          onDeposit={() => depositSheetRef.current?.snapToIndex(0)}
        />

        <Pressable
          className='flex-1 mx-2 mt-5'
          onPress={() => {
            setPreferredCheckoutPaymentMethod(RADIO_KEYS.E_SIM_WALLET);
            router.navigate('/(tabs)/(shop)');
          }}
        >
          <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='flex-1 flex-row items-center py-4 px-6 rounded-3xl'>
            <View className='w-[38] h-[38] rounded-2xl items-center justify-center' style={{ backgroundColor: accentOnCardColor }}>
              <Ionicons name='flash' size={19} color='#fff' />
            </View>
            <View className='ml-3 flex-1'>
              <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} bold>Buy eSIMs with stablecoins</ThemedText>
              <ThemedText style={{ color: colors.cardForeground, fontSize: 12.5, marginTop: 4 }}>
                No card fees · Fastest checkout
              </ThemedText>
            </View>
            <Ionicons name='chevron-forward' size={19} color={colors.cardForeground} />
          </ThemedView>
        </Pressable>


        {isAdvanced && <TokensCard gridTokens={gridTokens} hasTokens={tokens.length > 0} cardWidth={cardWidth} inset={inset} />}
        <TransactionsCard transactions={transactions} inset={inset} />
        {isAdvanced && <ContactsCard hasContacts={contacts.length > 0} recentContacts={recentContacts} cardWidth={cardWidth} inset={inset} />}
        {isAdvanced && acct === 'esim' && <EsimWalletsCard esimWallets={esimWallets} inset={inset} />}
      </ScrollView>
      <ReceiveSheet ref={receiveSheetRef} address={kokio.deviceWalletAddress ?? ''} />
      <DepositSheet ref={depositSheetRef} address={kokio.deviceWalletAddress ?? ''} />
      <WalletMenuSheet hasEsimWallets={esimWallets.length > 0} />
    </ThemedView>
  );
};

export default WalletPage;
