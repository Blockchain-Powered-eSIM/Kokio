import * as SecureStore from 'expo-secure-store';
import { p256 } from '@noble/curves/nist.js';
import { sha256 } from '@noble/hashes/sha2';
import * as base64url from 'jose/base64url';
import type { JWK } from 'jose';
import { DPOP_PRIVATE_KEY_KEY, DPOP_PUBLIC_KEY_KEY, THIS_DEVICE_ONLY } from '@/lib/storage/keys';

export type DpopKeyPair = {
  /** The raw 32-byte P-256 private key that signs DPoP proofs. */
  secretKey: Uint8Array;
  publicJwk: JWK;
  jkt: string;
};

// The private key's d, x and y are 32 bytes each on P-256; the uncompressed public point is 0x04 || x || y.
const COORDINATE_BYTES = 32;

// Module-scope memo: survives re-renders and provider remounts within one process.
// Cleared by clearDpopKeyPair() or process restart (new app launch loads from SecureStore).
let _memo: DpopKeyPair | null = null;
// In-flight guard: concurrent callers during app init all share the same promise
// so a key is generated exactly once even if getDpopKeyPair is awaited in parallel.
let _inFlight: Promise<DpopKeyPair> | null = null;

/** RFC 7638 thumbprint: SHA-256 of the required members in name order, no whitespace, base64url. */
export function jwkThumbprint(jwk: JWK): string {
  const canonical = JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y });
  return base64url.encode(sha256(new TextEncoder().encode(canonical)));
}

function _save(privateJwk: string, publicJwk: string): Promise<unknown> {
  return Promise.all([
    SecureStore.setItemAsync(DPOP_PRIVATE_KEY_KEY, privateJwk, THIS_DEVICE_ONLY),
    SecureStore.setItemAsync(DPOP_PUBLIC_KEY_KEY, publicJwk, THIS_DEVICE_ONLY),
  ]);
}

// Same JWK format the earlier WebCrypto build saved, so keys already on phones keep working.
function _generate(): { secretKey: Uint8Array; privateJwk: JWK; publicJwk: JWK } {
  const secretKey = p256.utils.randomSecretKey();
  const point = p256.getPublicKey(secretKey, false);
  const publicJwk: JWK = {
    kty: 'EC',
    crv: 'P-256',
    x: base64url.encode(point.slice(1, 1 + COORDINATE_BYTES)),
    y: base64url.encode(point.slice(1 + COORDINATE_BYTES)),
  };
  return { secretKey, privateJwk: { ...publicJwk, d: base64url.encode(secretKey) }, publicJwk };
}

async function _loadOrGenerate(): Promise<DpopKeyPair> {
  const [rawPrivate, rawPublic] = await Promise.all([
    SecureStore.getItemAsync(DPOP_PRIVATE_KEY_KEY),
    SecureStore.getItemAsync(DPOP_PUBLIC_KEY_KEY),
  ]);

  if (rawPrivate && rawPublic) {
    // A key saved by an older build could still go into a backup. Saving it again moves it to this-device-only.
    // Once per launch: the keychain cannot be asked which setting an item has.
    await _save(rawPrivate, rawPublic).catch(() => {});
    const privateJwk: JWK = JSON.parse(rawPrivate);
    const publicJwk: JWK = JSON.parse(rawPublic);
    const secretKey = base64url.decode(privateJwk.d ?? '');
    if (privateJwk.crv !== 'P-256' || secretKey.length !== COORDINATE_BYTES) {
      throw new Error('Stored DPoP key is not a P-256 private key');
    }
    return { secretKey, publicJwk, jkt: jwkThumbprint(publicJwk) };
  }

  const { secretKey, privateJwk, publicJwk } = _generate();
  await _save(JSON.stringify(privateJwk), JSON.stringify(publicJwk));
  return { secretKey, publicJwk, jkt: jwkThumbprint(publicJwk) };
}

export function getDpopKeyPair(): Promise<DpopKeyPair> {
  if (_memo) return Promise.resolve(_memo);
  if (_inFlight) return _inFlight;

  _inFlight = _loadOrGenerate()
    .then((pair) => { _memo = pair; return pair; })
    .finally(() => { _inFlight = null; });

  return _inFlight;
}

export async function clearDpopKeyPair(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(DPOP_PRIVATE_KEY_KEY),
    SecureStore.deleteItemAsync(DPOP_PUBLIC_KEY_KEY),
  ]);
  _memo = null;
}
