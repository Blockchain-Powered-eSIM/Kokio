import * as SecureStore from 'expo-secure-store';
import { Passkey } from 'react-native-passkey';
import { base64url } from 'jose';
import { PASSKEY_CONFIG } from '@/lib/constants/auth';
import { CREDENTIAL_ID_KEY } from '@/lib/storage/keys';
import { isUserCancelledPasskeyError } from '@/lib/chain/format-on-chain-error';
import { logger } from '@/lib/logger';

const CONFIRM_TIMEOUT_MS = 60_000;
const CHALLENGE_BYTES = 32;

/**
 * Asks for Face ID, fingerprint or the device passcode through the user's passkey.
 * Resolves false when the user cancels or the check fails.
 */
export async function confirmUser(): Promise<boolean> {
  // Only the prompt matters here: nothing checks the signature, so a local challenge is enough.
  const challenge = base64url.encode(crypto.getRandomValues(new Uint8Array(CHALLENGE_BYTES)));
  const credentialId = await SecureStore.getItemAsync(CREDENTIAL_ID_KEY);
  try {
    await Passkey.get({
      challenge,
      rpId: PASSKEY_CONFIG.RP_ID,
      timeout: CONFIRM_TIMEOUT_MS,
      // @ts-expect-error react-native-passkey does not export matched type PublicKeyCredentialDescriptor[]
      allowCredentials: credentialId ? [{ id: credentialId, type: 'public-key', transports: ['internal'] }] : [],
      userVerification: 'required',
    });
    return true;
  } catch (err) {
    if (!isUserCancelledPasskeyError(err)) logger.error('CONFIRM_USER_FAILED', { err });
    return false;
  }
}
