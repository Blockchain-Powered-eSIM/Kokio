import type { PasskeyGetRequest } from 'react-native-passkey';

type PasskeyAllowCredentials = NonNullable<PasskeyGetRequest['allowCredentials']>;

/** A passkey the user may sign with, in the plain WebAuthn shape the auth server sends. */
export type AllowedCredential = { id: string; type: string; transports?: readonly string[] };

/**
 * Hands allowed passkeys to react-native-passkey, whose types want its own transport enum
 * instead of the plain strings ("internal") WebAuthn uses. The values are the same.
 */
export function toAllowCredentials(credentials: readonly AllowedCredential[]): PasskeyAllowCredentials {
  return credentials as PasskeyAllowCredentials;
}
