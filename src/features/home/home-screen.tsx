import { useCallback } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ServiceStatusBadge } from "@/components/service-status/service-status-badge";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";

import ActiveESIMsScroll from "./components/active-esim-scroll";import Wallet from "./components/wallet-card";
import Hero from "./components/hero";
import { useKokio } from "@/hooks/use-kokio";
import { useWalletTokens } from "@/features/wallet/hooks/use-wallet-tokens";
import { useColors } from "@/hooks/use-colors";
import { useCooldownRefresh } from "@/hooks/use-cooldown-refresh";
import { DEVICE_ESIMS_KEY, ESIM_USAGE_ALL_KEY } from "@/lib/query-keys";

export default function HomeScreen() {
  const { kokio, setupKokio } = useKokio();
  const colors = useColors();
  const bg = colors.background;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { totalUsd: balance, isFetching: isBalanceLoading, refetch: refetchBalance } = useWalletTokens(kokio.deviceWalletAddress);

  const refreshHome = useCallback(
    () =>
      Promise.all([
        queryClient.refetchQueries({ queryKey: [DEVICE_ESIMS_KEY] }),
        queryClient.refetchQueries({ queryKey: [ESIM_USAGE_ALL_KEY] }),
        refetchBalance(),
      ]),
    [queryClient, refetchBalance],
  );
  const { refreshing, onRefresh } = useCooldownRefresh(refreshHome);

  const handleOpenWalletSetup = async () => {
    if (!kokio.sdk) {
      await setupKokio();
    }
    router.push("/(tabs)/(wallet)/create-wallet" as any);
  };

  const handleOpenWallet = () => {
    router.push("/(tabs)/(wallet)" as any);
  };

  return (
    // Top only: the tab bar already sits below this screen, so a bottom inset just leaves an empty strip above it.
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={["top"]}>
      <ScrollView
        style={{ backgroundColor: bg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
      >
        <Hero />
        <ActiveESIMsScroll />
        <Wallet
          isWalletAdded={!!kokio.userWallet}
          isWalletDeploying={kokio.isWalletDeploying}
          walletDeploymentError={kokio.walletDeploymentError}
          balance={balance}
          isBalanceLoading={isBalanceLoading}
          onRefreshBalance={() => refetchBalance()}
          onSetupWallet={handleOpenWalletSetup}
          onOpenWallet={handleOpenWallet}
        />
      </ScrollView>
      {/* Home has no header, so the badge sits over the hero image, which has nothing to tap. */}
      <View style={{ position: "absolute", top: insets.top + 8, right: 16 }}>
        <ServiceStatusBadge />
      </View>
    </SafeAreaView>
  );
}
