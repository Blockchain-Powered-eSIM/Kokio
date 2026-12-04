import React, { useRef, useCallback } from 'react';
import { View, ScrollView, RefreshControl, Image, Pressable, TouchableOpacity, ActivityIndicator, Linking, useWindowDimensions } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { useRouter } from 'expo-router';
import { useColors } from "@/hooks/use-colors";
import { useTheme } from '@/providers/theme-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import BottomSheet from '@gorhom/bottom-sheet';

import { WalletHeroCard } from './components/wallet-hero-card';
import { ContactAvatar } from '@/features/contacts/components/contact-avatar';
import { ReceiveSheet } from './components/receive-sheet';
import { TokenGrid, slotRowPadding } from './components/token-grid';
import { DepositSheet } from './components/deposit-sheet';
import { useKokio } from '@/hooks/use-kokio';
import { useEsims } from '@/features/esim/hooks/use-esims';
import { selectGridTokens, useWalletTokens } from './hooks/use-wallet-tokens';
import { useCustomTokens } from './hooks/use-custom-tokens';
import { sortContactsByRecentUse, useContacts } from '@/features/contacts/hooks/use-contacts';
import { useWalletActivityFeed } from './hooks/use-wallet-activity-feed';
import { isEsimWalletPending, selectEsimWallets } from '@/features/esim/esim-display';
import { EsimWalletRow } from './components/esim-wallet-row';
import { TransactionRow } from './components/transaction-row';
import { useCooldownRefresh } from '@/hooks/use-cooldown-refresh';
import { logger } from '@/lib/logger';
import { setPreferredCheckoutPaymentMethod } from '@/features/checkout/checkout-intent';
import { RADIO_KEYS } from '@/lib/constants/app';
import { WALLET_ICON_SIZE } from '@/lib/constants/wallet';

const HIDDEN_COST_BLOG_URL = 'https://kokio.app/blogs/where-your-sim-data-goes';


// Count of most recent wallet-activity entries the compact preview card shows before "See all" is needed
const TRANSACTIONS_PREVIEW_COUNT = 3;
const ESIM_WALLETS_PREVIEW_COUNT = 5;

// Cards sit CARD_MARGIN in from the screen, and the gap between sections is the gap left under the last one.
const CARD_MARGIN = 8;
const SECTION_GAP = 20;
// Send / Receive / Deposit: three equal columns with a round icon centred in each.
const ACTION_GAP = 8;
// "Add new" plus the three most recent contacts.
const CONTACT_SLOTS = 4;

/**
 * Distance from a card's left edge to its content, so balance, tokens, transactions and contacts all
 * start where the Send icon does. Headings use the BASE badge's edge, which is fixed (px-6 / ml-6).
 */
function contentInset(screenWidth: number): number {
  const actionColumn = (screenWidth - 2 * CARD_MARGIN - 2 * ACTION_GAP) / 3;
  return (actionColumn - WALLET_ICON_SIZE) / 2;
}

const actionIconStyle = {
  width: WALLET_ICON_SIZE,
  height: WALLET_ICON_SIZE,
  borderRadius: WALLET_ICON_SIZE / 2,
  alignItems: 'center',
  justifyContent: 'center',
} as const;

const WALLET_BENEFITS: { icon: keyof typeof Ionicons.glyphMap; title: string; description: string }[] = [
  { icon: 'wallet-outline', title: 'Pay in stablecoins (USDC and more)', description: 'No card fees, no foriegn markup, no surprise declines' },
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
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = screenWidth - 2 * CARD_MARGIN;
  const inset = contentInset(screenWidth);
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
  const settingUpCount = esimWallets.filter(isEsimWalletPending).length;

  if (acct === 'fiat') {
    return (
      <ThemedView className='flex-1 h-full w-full bg-black'>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <ThemedView darkColor={colors.card} lightColor={colors.card} style={{ borderRadius: 21, padding: 18 }}>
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
        <View className='flex-1  mb-2'>
          <WalletHeroCard
            address={kokio.deviceWalletAddress}
            balance={deviceBalance}
            isBalanceLoading={isDeviceBalanceLoading}
            onRefreshBalance={() => refetchDeviceBalance()}
            balanceInset={inset}
          />
        </View>
        <View className='flex-1 gap-x-2 flex-row  mx-2 '>
          <Pressable onPress={() => router.push('/(tabs)/(wallet)/(contacts)/send-to-contact')} className='flex-1'>
            <ThemedView lightColor={colors.card} darkColor={colors.card} className='flex-1 rounded-3xl py-5  justify-center items-center'>
              <View style={[actionIconStyle, { backgroundColor: colors.warning }]}>
                <Ionicons name='arrow-up' size={20} color='#fff' />
              </View>
              <ThemedText variant='sm' lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='text-white mt-2' bold>Send</ThemedText>
            </ThemedView>
          </Pressable>
          <Pressable onPress={() => receiveSheetRef.current?.snapToIndex(0)} className='flex-1'>
            <ThemedView lightColor={colors.card} darkColor={colors.card} className='flex-1 rounded-3xl py-5  justify-center items-center'>
              <View style={[actionIconStyle, { backgroundColor: colors.success }]}>
                <Ionicons name='arrow-down' size={20} color='#fff' />
              </View>
              <ThemedText variant='sm' lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='text-white mt-2' bold>Recieve</ThemedText>
            </ThemedView>
          </Pressable>
          <Pressable onPress={() => depositSheetRef.current?.snapToIndex(0)} className='flex-1'>
            <ThemedView lightColor={colors.card} darkColor={colors.card} className='flex-1 rounded-3xl py-5  justify-center items-center'>
              <View style={[actionIconStyle, { backgroundColor: colors.systemBlue }]}>
                <Ionicons name='add-circle-outline' size={22} color='#fff' />
              </View>
              <ThemedText variant='sm' lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='text-white mt-2' bold>Deposit</ThemedText>
            </ThemedView>
          </Pressable>
        </View>

        <Pressable
          className='flex-1 mx-2 mt-5'
          onPress={() => {
            setPreferredCheckoutPaymentMethod(RADIO_KEYS.E_SIM_WALLET);
            router.navigate('/(tabs)/(shop)');
          }}
        >
          <ThemedView lightColor={colors.card} darkColor={colors.card} className='flex-1 flex-row items-center py-4 px-6 rounded-3xl'>
            <View className='w-[38] h-[38] rounded-2xl items-center justify-center' style={{ backgroundColor: accentOnCardColor }}>
              <Ionicons name='flash' size={19} color='#fff' />
            </View>
            <View className='ml-3 flex-1'>
              <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} bold>Buy eSIMs with stablecoins</ThemedText>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <ThemedText style={{ color: colors.cardForeground, fontSize: 12.5 }}>No fees</ThemedText>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 18 }}>
                  <Ionicons name='flash' size={11} color={colors.cardForeground} />
                  <ThemedText style={{ color: colors.cardForeground, fontSize: 12.5 }}>Fastest</ThemedText>
                </View>
              </View>
            </View>
            <Ionicons name='chevron-forward' size={19} color={colors.cardForeground} />
          </ThemedView>
        </Pressable>


        <Pressable className='flex-1' onPress={() => router.push("/(tabs)/(wallet)/tokens")}>
          <ThemedView lightColor={colors.card} darkColor={colors.card} className='flex-1 mx-2  py-3 rounded-3xl mt-5 '>
            <View className='flex-row justify-between'>
              <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className=' ml-6'>Tokens</ThemedText>
              {tokens.length > 0 &&
                <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className=' mr-5'>See all</ThemedText>}
            </View>
            <TokenGrid tokens={gridTokens} width={cardWidth} iconInset={inset} iconSize={WALLET_ICON_SIZE} />
          </ThemedView>
        </Pressable>
        <Pressable className='flex-1' onPress={()=>router.push('/(tabs)/(wallet)/transactions')}>
        <ThemedView lightColor={colors.card} darkColor={colors.card} className='flex-1 mx-2  py-3 rounded-3xl mt-5 '>
          <View className='flex-row justify-between'>
            <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className=' ml-6'>Transactions</ThemedText>
            {transactions.length > 0 &&
              <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className=' mr-5'>See all</ThemedText>}
          </View>
          {transactions.length > 0 ?
            <View className='flex-1 gap-y-6 mt-5 mb-3'>
              {transactions.map((item, index) => (
                <TransactionRow key={`${item.id}-${index}`} item={item} color={colors.cardForeground} inset={inset} />
              ))}
            </View> :
            <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className=' mt-5 ml-6 mb-2' >No Transactions to show</ThemedText>}

        </ThemedView>
        </Pressable>
        <ThemedView lightColor={colors.card} darkColor={colors.card} className='flex-1 mx-2 py-3 rounded-3xl mt-5 '>
          <Pressable onPress={()=>router.push('/(tabs)/(wallet)/(contacts)')}>
            <View className='flex-row justify-between'>
              <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className=' ml-6'>Contacts</ThemedText>
              {contacts.length > 0 &&
                <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className=' mr-5'>See all</ThemedText>}
            </View>
          </Pressable>
          <View
            className='flex-row mt-5 mb-3'
            style={{ paddingHorizontal: slotRowPadding(cardWidth, inset, WALLET_ICON_SIZE, CONTACT_SLOTS) }}
          >
            {/* Add contact is always the first item in this list. */}
            <Pressable onPress={() => router.push('/(tabs)/(wallet)/(contacts)/add-contact')} className='flex-1 items-center'>
              <View className='flex-col items-center'>
                <View style={[actionIconStyle, { backgroundColor: colors.warning }]}>
                  {/* Same share of the circle as before (30 × 26 in 53). */}
                  <Image
                    source={require("@/assets/images/wallet/add_contact.png")}
                    style={{ width: WALLET_ICON_SIZE * 0.57, height: WALLET_ICON_SIZE * 0.49 }}
                  />
                </View>
                <View className='flex-col items-start mt-3 '>
                  <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground}>Add new</ThemedText>
                </View>
              </View>
            </Pressable>
            {recentContacts.map((person) => (
              <Pressable
                key={person.id}
                onPress={() => router.push({ pathname: '/(tabs)/(wallet)/(contacts)/contact-details', params: { id: person.id, alias: person.alias, avatarColorKey: person.avatarColorKey, walletAddress: person.walletAddress } })}
                className='flex-1 items-center'
              >
                <View className='flex-col items-center'>
                  <ContactAvatar seed={person.id} colorKey={person.avatarColorKey} alias={person.alias} size={WALLET_ICON_SIZE} />
                  <View className='flex-col items-start mt-3 '>
                    <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} numberOfLines={1} style={{ maxWidth: 72 }}>{person?.alias}</ThemedText>
                  </View>
                </View>
              </Pressable>
            ))}
            {/* Empty slots keep each contact in the same place however many there are. */}
            {Array.from({ length: CONTACT_SLOTS - 1 - recentContacts.length }, (_, i) => <View key={i} className='flex-1' />)}
          </View>
        </ThemedView>
        {acct === 'esim' && (
          <View className='mx-2 mt-5'>
            <ThemedView lightColor={colors.card} darkColor={colors.card} className='py-3 px-6 rounded-3xl'>
              <View className='flex-row justify-between items-center'>
                <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} bold>eSIM wallets</ThemedText>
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
        )}

      </ScrollView>
      <ReceiveSheet ref={receiveSheetRef} address={kokio.deviceWalletAddress ?? ''} />
      <DepositSheet ref={depositSheetRef} address={kokio.deviceWalletAddress ?? ''} />
    </ThemedView>
  );
};

export default WalletPage;
