// Add global shims
import "react-native-get-random-values";
import "@/lib/native-runtime-setup";

import { useFonts } from "expo-font";
import { Stack, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { View } from "react-native";
import { useEffect, useState } from "react";
import "react-native-reanimated";
// global.css sits at the project root, outside the @/ alias.
// eslint-disable-next-line no-restricted-imports
import "../../global.css";

import useBootstrap from "@/lib/bootstrap/use-bootstrap";
import { Providers } from "@/providers";
import FullScreenLoader from "@/components/ui/full-screen-loader";
import { KokioSplash, useIntroShown } from "@/components/kokio-loader";
import { AuthenticationModal } from "@/features/auth/components/authentication-modal";
import { StepUpPromptModal } from "@/features/auth/components/step-up-prompt-modal";
import { AppUpdateGate } from "@/features/app-update/app-update-gate";
import { ServiceStatusPill } from "@/components/service-status/service-status-pill";
import { setUnauthenticatedHandler } from "@/lib/api/http-client";
import { useAuthStore } from "@/lib/auth/auth-store";
import { ThemeModeProvider } from "@/providers/theme-context";
import { useConnectivity, useOfflineRedirect } from "@/features/offline/hooks/use-offline-redirect";

// Prevent splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [bootstrapDismissed, setBootstrapDismissed] = useState(false);
  const [loaded] = useFonts({
    "Lexend-Light": require("@/assets/fonts/Lexend-Light.ttf"),
    Lexend: require("@/assets/fonts/Lexend-Regular.ttf"),
    "Lexend-Medium": require("@/assets/fonts/Lexend-Medium.ttf"),
    "Lexend-SemiBold": require("@/assets/fonts/Lexend-SemiBold.ttf"),
    "Lexend-Bold": require("@/assets/fonts/Lexend-Bold.ttf"),
    "Lexend-Black": require("@/assets/fonts/Lexend-Black.ttf"),
  });

  const { isLoading, error: bootstrapError, refresh: refreshBootstrap } = useBootstrap();

  const { confirmedOffline, pathnameRef } = useConnectivity();

  // Rehydrate persisted tokens from SecureStore and wire the unauthenticated
  // redirect handler so httpService can navigate on refresh failure.
  useEffect(() => {
    useAuthStore.getState().loadPersistedTokens();
    setUnauthenticatedHandler(() => router.replace("/"));
  }, []);

  // The native splash is the plain background. Hand over to the animated splash as soon as it can draw: fonts
  // in (for its wordmark) and the intro flag read. It then covers the app until start-up finishes.
  const { introShown, markIntroShown } = useIntroShown();
  const [splashDone, setSplashDone] = useState(false);
  const canDrawSplash = loaded && introShown !== null;
  useEffect(() => {
    if (canDrawSplash) SplashScreen.hideAsync();
  }, [canDrawSplash]);

  const showLoader = !bootstrapDismissed && (!loaded || isLoading || !!bootstrapError);

  useOfflineRedirect(confirmedOffline, showLoader, pathnameRef);

  const inner =
    showLoader ? (
      <FullScreenLoader
        error={bootstrapError}
        onRetry={bootstrapError ? refreshBootstrap : undefined}
        onContinue={bootstrapError ? () => setBootstrapDismissed(true) : undefined}
      />
    ) : (
      <Providers>
      <View style={{ flex: 1 }}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="+not-found" />
          <Stack.Screen name="offline"options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="moonpay-return" options={{ headerShown: false }} />
          <Stack.Screen name="privacy-policy" options={{ headerShown: false, presentation: "modal" }} />
          <Stack.Screen name="refer-and-earn" options={{ headerShown: false, presentation: "modal" }} />
        </Stack>
      </View>
      <ServiceStatusPill />
      <AuthenticationModal />
      <StepUpPromptModal />
      <AppUpdateGate />
    </Providers>
    );

  return (
    <ThemeModeProvider>
      {inner}
      {canDrawSplash && !splashDone && (
        <KokioSplash
          // The full drop-in intro only on the first launch after install; afterwards the pills loop until ready.
          intro={!introShown}
          // A start-up error is ready too: the splash fades to reveal the Retry screen.
          ready={!isLoading}
          onFinish={() => {
            if (!introShown) markIntroShown();
            setSplashDone(true);
          }}
        />
      )}
    </ThemeModeProvider>
  );
}
