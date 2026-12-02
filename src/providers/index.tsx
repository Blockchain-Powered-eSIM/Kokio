import React, { ReactNode, useMemo } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from 'expo-router';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';

import { AuthRelayProvider } from './auth-provider';
import { KokioProvider } from './kokio-provider';
import { KokioStripeProvider } from './stripe-provider';
import { ToastProvider } from './toast-context';
import { useColors } from '@/hooks/use-colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { DEVICE_ESIMS_KEY, DEVICE_ORDERS_KEY } from '@/lib/query-keys';
import { queryClient, asyncStoragePersister, PERSIST_BUSTER, stripActivationCodes } from '@/lib/api/query-client';

export { queryClient, asyncStoragePersister };

// ─── Persisted query keys ──────────────────────────────────────────────────────
const PERSISTED_KEYS: Set<string> = new Set([DEVICE_ESIMS_KEY, DEVICE_ORDERS_KEY]);

export const Providers = ({ children }: { children: ReactNode }) => {
  const colorScheme = useColorScheme();
  const { background } = useColors();
  // The navigator's own background shows wherever a screen does not reach, like behind the
  // rounded corners of the keyboard.
  const navigationTheme = useMemo(() => {
    const base = colorScheme === 'dark' ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background } };
  }, [colorScheme, background]);

  return (
    <ThemeProvider value={navigationTheme}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <PersistQueryClientProvider
            client={queryClient}
            persistOptions={{
              persister: asyncStoragePersister,
              buster: PERSIST_BUSTER,
              dehydrateOptions: {
                shouldDehydrateQuery: (query) =>
                  PERSISTED_KEYS.has(query.queryKey[0] as string),
                serializeData: stripActivationCodes,
              },
            }}
          >
            <KokioStripeProvider>
              <AuthRelayProvider>
                <KokioProvider>
                  <ToastProvider>{children}</ToastProvider>
                </KokioProvider>
              </AuthRelayProvider>
            </KokioStripeProvider>
          </PersistQueryClientProvider>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </ThemeProvider>
  );
};
