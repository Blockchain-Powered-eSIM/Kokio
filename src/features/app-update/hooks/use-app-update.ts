import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import * as Application from 'expo-application';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORE_URL } from '@/lib/constants/app';
import { DISMISSED_UPDATE_VERSION_KEY } from '@/lib/storage/keys';
import { logger } from '@/lib/logger';
import { updateKind, type UpdateKind } from '../app-version';

/** The two versions the backend sends with its health check. */
export interface ClientVersions {
  minClientVersion?: string | null;
  latestClientVersion?: string | null;
}

export interface AppUpdate {
  kind: UpdateKind;
  installedVersion: string | null;
  /** Remembers the offered version, so the soft prompt stays hidden until the next release. */
  dismiss: () => void;
  openStore: () => void;
}

/** Whether to ask for an update, from the installed store version and the versions the backend sends. */
export function useAppUpdate({ minClientVersion, latestClientVersion }: ClientVersions): AppUpdate {
  // The store version: an over-the-air update never changes it.
  const installedVersion = Application.nativeApplicationVersion;
  // undefined until storage is read, so a dismissed prompt does not flash on launch.
  const [dismissedVersion, setDismissedVersion] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    AsyncStorage.getItem(DISMISSED_UPDATE_VERSION_KEY)
      .then(setDismissedVersion)
      .catch((err) => {
        logger.error('UPDATE_DISMISSED_READ_FAILED', { err });
        setDismissedVersion(null);
      });
  }, []);

  const kind =
    dismissedVersion === undefined
      ? null
      : updateKind({ installed: installedVersion, minClientVersion, latestClientVersion, dismissedVersion });

  const dismiss = useCallback(() => {
    if (!latestClientVersion) return;
    setDismissedVersion(latestClientVersion);
    AsyncStorage.setItem(DISMISSED_UPDATE_VERSION_KEY, latestClientVersion).catch((err) =>
      logger.error('UPDATE_DISMISSED_SAVE_FAILED', { err }),
    );
  }, [latestClientVersion]);

  const openStore = useCallback(() => {
    if (!STORE_URL) {
      logger.error('UPDATE_STORE_URL_MISSING');
      return;
    }
    Linking.openURL(STORE_URL).catch((err) => logger.error('UPDATE_STORE_OPEN_FAILED', { err }));
  }, []);

  return { kind, installedVersion, dismiss, openStore };
}
