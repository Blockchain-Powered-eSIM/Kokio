import { p256 } from '@noble/curves/nist.js';
import { sha256 } from '@noble/hashes/sha2';
import * as base64url from 'jose/base64url';
import { v4 as uuidv4 } from 'uuid';
import { getDpopKeyPair } from './dpop-keystore';
import { logger } from '@/lib/logger';

const encodeJson = (value: unknown): string => base64url.encode(new TextEncoder().encode(JSON.stringify(value)));

export type BuildDpopProofParams = {
  /** Full request URL without query string or fragment (RFC 9449 §4.2 htu). */
  htu: string;
  /** HTTP method in uppercase (GET, POST, …). */
  htm: string;
  /** Server-issued nonce, included verbatim when present. */
  nonce?: string;
  /**
   * Current access token, when calling a DPoP-protected resource.
   * Omit on `/auth/token`, where no token exists yet.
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
  const { secretKey, publicJwk } = await getDpopKeyPair();

  const ath = accessToken === undefined
    ? undefined
    : base64url.encode(sha256(new TextEncoder().encode(accessToken)));

  const payload: Record<string, unknown> = {
    jti: uuidv4(),
    htm,
    htu,
    iat: Math.floor(Date.now() / 1_000) + clockOffsetSeconds,
  };
  if (nonce !== undefined) payload.nonce = nonce;
  if (ath !== undefined) payload.ath = ath;

  logger.debug('DPOP_PROOF_PAYLOAD', { htm, htu, nonce, ath });

  const signingInput = `${encodeJson({ typ: 'dpop+jwt', alg: 'ES256', jwk: publicJwk })}.${encodeJson(payload)}`;
  // ES256 (RFC 7518 §3.4): ECDSA P-256 over SHA-256 of the signing input, sent as the 64-byte r‖s pair.
  // p256.sign does the SHA-256 itself and returns that form by default, so it gets the input, not a hash.
  const signature = p256.sign(new TextEncoder().encode(signingInput), secretKey);
  return `${signingInput}.${base64url.encode(signature)}`;
}
