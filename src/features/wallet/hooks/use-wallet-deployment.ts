import { useCallback } from "react";
import { type Hex } from "viem";
import * as SecureStore from "expo-secure-store";
import { useKokio } from "@/hooks/use-kokio";
import { requestWalletDeployment } from "@/lib/api/bff/wallet";
import { BffError } from "@/lib/api/bff/client";
import { CREDENTIAL_ID_KEY } from "@/lib/storage/keys";
import { logger } from "@/lib/logger";

// Thrown only when this device never signed up (no wallet address or passkey saved), so callers send the user to
// sign up. Missing wallet details after a reinstall are fetched again instead.
export class MissingSignupDataError extends Error {
  constructor() {
    super("Required signup data is missing.");
    this.name = "MissingSignupDataError";
  }
}

// Deployment is processed by a backend cron (every 5 minutes, up to 6-7
// minutes worst case), so this only submits the request and returns
// immediately — it never blocks waiting for completion. providers/kokio-provider.tsx's
// beginWalletDeploymentWatch takes over confirming it in the background,
// which keeps working even if the caller navigates away right after this
// resolves.
export type DeployDeviceWalletResult =
  | { status: 'already_deployed'; walletAddress: string }
  | { status: 'submitted'; walletAddress: string };

export function useWalletDeployment() {
  const { kokio, restoreAccountProfile, setupKokioUserWallet, beginWalletDeploymentWatch } = useKokio();

  const deployDeviceWallet = useCallback(async (): Promise<DeployDeviceWalletResult> => {
    const { deviceWalletAddress, deviceUID, userPasskey, rawSalt, sdk } = kokio;
    if (!deviceWalletAddress) throw new MissingSignupDataError();

    // Sign-in after a reinstall fetches these; if that failed, fetch them now rather than asking to sign up again.
    if (!userPasskey?.x || !userPasskey?.y || !rawSalt) {
      const credentialId = userPasskey?.credentialId ?? (await SecureStore.getItemAsync(CREDENTIAL_ID_KEY));
      if (!credentialId) throw new MissingSignupDataError();
      logger.debug('WALLET_DETAILS_RESTORING');
      await restoreAccountProfile(credentialId);
    }

    try {
      await requestWalletDeployment();
    } catch (err) {
      if (!(err instanceof BffError) || err.code !== 'WALLET_ALREADY_DEPLOYED') throw err;

      // Right after a restore there is no SDK yet; the provider derives the wallet itself once there is.
      if (sdk && userPasskey?.x && userPasskey?.y && rawSalt) {
        const ownerKey: [Hex, Hex] = [userPasskey.x, userPasskey.y];
        const deviceWallet = await sdk.smartAccount.getSmartWallet(deviceUID, ownerKey, BigInt(rawSalt));
        await setupKokioUserWallet(deviceUID, deviceWallet);
      }
      return { status: 'already_deployed', walletAddress: deviceWalletAddress };
    }

    // Before the SDK is ready this only marks the watch as pending; the provider starts it once it is.
    beginWalletDeploymentWatch();
    return { status: 'submitted', walletAddress: deviceWalletAddress };
  }, [kokio, restoreAccountProfile, setupKokioUserWallet, beginWalletDeploymentWatch]);

  return { deployDeviceWallet };
}
