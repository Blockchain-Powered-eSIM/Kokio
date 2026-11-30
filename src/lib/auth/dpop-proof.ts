import { SignJWT, base64url } from 'jose';
import { v4 as uuidv4 } from 'uuid';
import { getDpopKeyPair } from './dpop-keystore';
import { logger } from '@/lib/logger';

export type BuildDpopProofParams = {
  /** Full request URL — no query string or fragment (RFC 9449 §4.2 htu). */
  htu: string;
  /** HTTP method in uppercase (GET, POST, …). */
  htm: string;
  /** Server-issued nonce, included verbatim when present. */
  nonce?: string;
  /**
   * Current access token, when calling a DPoP-protected resource.
   * Omit on `/auth/token` — no token exists yet at that point.
   * When present, ath = base64url(SHA-256(accessToken)) is added per RFC 9449 §4.2.
   */
  accessToken?: string;
};

// Server time minus device time, in seconds. The BFF rejects a proof whose iat is more than
// 60 s off its own clock, so a phone with a wrong clock would fail every authenticated call.
let clockOffsetSeconds = 0;

/**
 * On a `DPOP_PROOF_STALE` rejection, aligns future proofs to the server clock from the response's
 * HTTP `Date` header. Returns true when the clock was synced and the request should be retried.
 * Shared by the BFF client and the auth server client.
 */
export function syncClockOnStaleProof(
  errorCode: string | undefined,
  serverDate: string | null | undefined,
): boolean {
  if (errorCode !== 'DPOP_PROOF_STALE' || !serverDate) return false;
  const serverMs = Date.parse(serverDate);
  if (Number.isNaN(serverMs)) return false;
  clockOffsetSeconds = Math.round((serverMs - Date.now()) / 1_000);
  logger.debug('DPOP_CLOCK_SYNCED', { clockOffsetSeconds });
  return true;
}

/**
 * Builds a fresh DPoP proof JWT (compact JWS) for one outgoing request.
 *
 * Header:  { typ: 'dpop+jwt', alg: 'ES256', jwk: <public key> }
 * Payload: { jti, htm, htu, iat, nonce?, ath? }
 *
 * The proof is signed with the device's long-lived DPoP private key from
 * dpopKeystore. Each call produces a unique jti, making proofs single-use.
 */
export async function buildDpopProof({
  htu,
  htm,
  nonce,
  accessToken,
}: BuildDpopProofParams): Promise<string> {
  const { privateKey, publicJwk } = await getDpopKeyPair();

  let ath: string | undefined;
  if (accessToken !== undefined) {
    const hash = await globalThis.crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(accessToken),
    );
    ath = base64url.encode(new Uint8Array(hash));
  }

  const payload: Record<string, unknown> = { jti: uuidv4(), htm, htu };
  if (nonce !== undefined) payload.nonce = nonce;
  if (ath !== undefined) payload.ath = ath;

  logger.debug('DPOP_PROOF_PAYLOAD', { htm, htu, nonce, ath });

  return new SignJWT(payload)
    .setProtectedHeader({ typ: 'dpop+jwt', alg: 'ES256', jwk: publicJwk })
    .setIssuedAt(Math.floor(Date.now() / 1_000) + clockOffsetSeconds)
    .sign(privateKey);
}
