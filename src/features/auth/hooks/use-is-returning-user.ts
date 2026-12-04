import { useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { DEVICE_WALLET_ADDRESS_KEY } from "@/lib/storage/keys";

/**
 * Whether this device already finished passkey setup, so the auth sheet can show a single Log In
 * button instead of the New/Existing choice. null until the one-off SecureStore check resolves.
 */
export function useIsReturningUser(deviceWalletAddress: string) {
  const [storedCheck, setStoredCheck] = useState<boolean | null>(null);
  // Once an address has been seen, losing it is a deliberate "Logout and Clear Data", so trust that at once
  // instead of re-checking SecureStore, which would briefly show the stale "Log In" button.
  const [seenAddress, setSeenAddress] = useState(!!deviceWalletAddress);
  if (deviceWalletAddress && !seenAddress) setSeenAddress(true);

  const needsCheck = !deviceWalletAddress && !seenAddress;
  useEffect(() => {
    if (!needsCheck) return;
    let cancelled = false;
    SecureStore.getItemAsync(DEVICE_WALLET_ADDRESS_KEY).then((stored) => {
      if (!cancelled) setStoredCheck(!!stored);
    });
    return () => {
      cancelled = true;
    };
  }, [needsCheck]);

  if (deviceWalletAddress) return true;
  if (seenAddress) return false;
  return storedCheck;
}
