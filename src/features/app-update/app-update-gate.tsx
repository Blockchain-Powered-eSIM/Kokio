import React from 'react';

import { UpdateSheet } from './components/update-sheet';
import { useAppUpdate, type ClientVersions } from './hooks/use-app-update';

/**
 * Shows the required update prompt below the minimum version, or the dismissible one below the latest.
 * Mount once at the root, after everything else, and pass the versions from the health check.
 */
export function AppUpdateGate(versions: ClientVersions) {
  const { kind, installedVersion, dismiss, openStore } = useAppUpdate(versions);
  return (
    <UpdateSheet
      visible={kind !== null}
      required={kind === 'hard'}
      installedVersion={installedVersion}
      requiredVersion={versions.minClientVersion}
      onUpdate={openStore}
      onDismiss={dismiss}
    />
  );
}
