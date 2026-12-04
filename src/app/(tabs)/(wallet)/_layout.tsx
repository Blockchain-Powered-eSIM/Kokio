import { Stack, router } from "expo-router";

import { Platform, type ColorValue } from "react-native";

import { ROUTE_NAMES, TRANSACTION_FROM_CONTACT, TRANSACTION_FROM_SEND } from "@/lib/constants/routes";

import { TopHeader } from "@/components/header";
import { WalletHeaderRight, WalletMenuButton } from "@/features/wallet/components/wallet-menu-sheet";
import { HeaderBackControl, stackScreenOptions, useStackHeaderOptions } from "@/components/navigation/stack-header";


export default function WalletStack() {
  const headerOptions = useStackHeaderOptions();
  return (
    <Stack screenOptions={headerOptions}>
      {/* iOS: the native bar, so it draws its glass around the menu button and the service badge.
          Android has no glass, and the native bar there is taller with a bigger title, so use the
          same TopHeader as Shop and Orders (its right slot adds the service badge itself). */}
      <Stack.Screen
        name={ROUTE_NAMES.HOME}
        options={
          Platform.OS === "ios"
            ? { title: "Wallet", headerRight: () => <WalletHeaderRight /> }
            : { header: () => <TopHeader title="Wallet" style={{ justifyContent: "center" }} rightElement={<WalletMenuButton />} /> }
        }
      />
      <Stack.Screen
        name={ROUTE_NAMES.CREATE_WALLET}
        options={{ title: "" }}
      />
      <Stack.Screen
        name={ROUTE_NAMES.ESIM_WALLET}
        options={({ route }: any) => ({
          title: route?.params?.name ? `${route.params.name} eSIM wallet` : "eSIM wallet",
          headerTitleAlign: "center",
          // A function-valued `options` isn't merged against the Stack's own
          // `screenOptions` - see the Shop stack's COVERAGE screen for the
          // same pattern - so the shared back control has to be re-specified
          // here or this screen falls back to the unthemed native default.
          headerLeft: stackScreenOptions.headerLeft,
        })}
      />

      <Stack.Screen
        name={ROUTE_NAMES.TRANSACTION_DETAILS}
        options={({ route }: any) => ({
          title: "Transaction Details",
          // dismissTo pops to a screen that's already in the stack (navigate would push a
          // duplicate) and swaps itself for it otherwise.
          headerLeft: ({ tintColor }: { tintColor?: ColorValue }) => (
            <HeaderBackControl
              tintColor={tintColor}
              onPress={() => {
                const from = route?.params?.from;
                if (from === TRANSACTION_FROM_CONTACT) router.back();
                else if (from === TRANSACTION_FROM_SEND) router.dismissTo("/(tabs)/(wallet)");
                else router.dismissTo("/(tabs)/(wallet)/transactions");
              }}
            />
          ),
        })}
      />

      <Stack.Screen name={ROUTE_NAMES.TOKENS} options={{ title: "Tokens" }} />

      <Stack.Screen name={ROUTE_NAMES.TRANSACTIONS}options={{ title: "Transactions" }} />

      <Stack.Screen name={ROUTE_NAMES.ESIM_WALLETS} options={{ title: "eSIM wallets" }} />

      <Stack.Screen
        name={ROUTE_NAMES.CONTACTS}
        options={{ headerShown: false }}
      />
      
      </Stack>
  );
}
