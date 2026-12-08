import React from 'react';

import { HardUpdateScreen } from './components/hard-update-screen';
import { SoftUpdateSheet } from './components/soft-update-sheet';
import { useAppUpdate, type ClientVersions } from './hooks/use-app-update';

/**
 * Shows the blocking update screen below the minimum version, or the dismissible sheet below the latest.
 * Mount once at the root, after everything else, and pass the versions from the health check.
 */
export function AppUpdateGate(versions: ClientVersions) {
  const { kind, installedVersion, dismiss, openStore } = useAppUpdate(versions);
  return (
    <>
      <SoftUpdateSheet visible={kind === 'soft'} onUpdate={openStore} onDismiss={dismiss} />
      <HardUpdateScreen
        visible={kind === 'hard'}
        installedVersion={installedVersion}
        requiredVersion={versions.minClientVersion}
        onUpdate={openStore}
      />
    </>
  );
}
