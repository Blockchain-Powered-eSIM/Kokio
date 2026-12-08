import React from 'react';

import { useBffHealth } from '@/hooks/use-bff-health';
import { UpdateSheet } from './components/update-sheet';
import { useAppUpdate } from './hooks/use-app-update';

/**
 * Shows the required update prompt below the minimum version, or the dismissible one below the latest,
 * from the versions the health check returns. Mount once at the root, after everything else.
 */
export function AppUpdateGate() {
  const { clientVersions = {} } = useBffHealth();
  const { kind, installedVersion, dismiss, openStore } = useAppUpdate(clientVersions);
  return (
    <UpdateSheet
      visible={kind !== null}
      required={kind === 'hard'}
      installedVersion={installedVersion}
      requiredVersion={clientVersions.minClientVersion}
      onUpdate={openStore}
      onDismiss={dismiss}
    />
  );
}
