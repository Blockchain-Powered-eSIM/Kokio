import { QueryClient, onlineManager } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

// React Query cannot see the phone's connection on its own. With this, requests wait while offline
// and every query on screen (the service health check included) runs again on reconnect.
// An unknown reachability counts as online, so a slow probe never holds requests back.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    setOnline(state.isConnected !== false && state.isInternetReachable !== false);
  }),
);

// Extracted from providers/index.tsx so non-provider modules (e.g.
// kokio-provider.tsx) can invalidate queries without importing providers/index.tsx
// and creating an import cycle (index.tsx -> kokio-provider.tsx -> index.tsx).
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

// Single flat key in AsyncStorage. providers/index.tsx's dehydrateOptions
// filter ensures only its PERSISTED_KEYS queries are written here.
export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key:     'kokio.rq.cache',
});

/** Changing this drops every cache saved under an older value. It was bumped so saved activation codes get deleted. */
export const PERSIST_BUSTER = 'no-activation-codes';

// Anyone holding an activation code can install the eSIM, so codes stay in memory only.
// Every eSIM and order fetch returns them again.
const ACTIVATION_CODE_FIELDS = new Set(['smdpAddress', 'matchingId', 'installationDetails']);

/** A copy of query data with every activation code field removed, at any depth. Never changes the live cache. */
export function stripActivationCodes<T>(data: T): T {
  if (data === undefined) return data;
  return JSON.parse(JSON.stringify(data, (key, value) => (ACTIVATION_CODE_FIELDS.has(key) ? undefined : value)));
}
