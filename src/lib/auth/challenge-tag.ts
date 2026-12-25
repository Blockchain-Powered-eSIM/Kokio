import { sha256 } from '@noble/hashes/sha2';
import * as base64url from 'jose/base64url';

// The wallet signs raw 32-byte hashes with the same passkey, so a login or step-up
// signature over the server's raw challenge could pass as a wallet signature.
// Must match the auth server exactly.
const AUTH_CHALLENGE_TAG = 'kokio-auth-login-v1:';

/** Returns base64url(sha256(tag + challenge bytes)) for a base64url challenge from the auth server. */
export function tagAuthChallenge(serverChallenge: string): string {
  const tag = new TextEncoder().encode(AUTH_CHALLENGE_TAG);
  const challenge = base64url.decode(serverChallenge);
  const message = new Uint8Array(tag.length + challenge.length);
  message.set(tag);
  message.set(challenge, tag.length);
  return base64url.encode(sha256(message));
}
