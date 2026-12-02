import * as SecureStore from 'expo-secure-store';
import { generateKeyPair, exportJWK, importJWK, calculateJwkThumbprint } from 'jose';
import type { JWK } from 'jose';
import { DPOP_PRIVATE_KEY_KEY, DPOP_PUBLIC_KEY_KEY, THIS_DEVICE_ONLY } from '@/lib/storage/keys';

export type DpopKeyPair = {
  privateKey: CryptoKey;
  publicJwk: JWK;
  jkt: string;
};

// Module-scope memo: survives re-renders and provider remounts within one process.
// Cleared by clearDpopKeyPair() or process restart (new app launch loads from SecureStore).
let _memo: DpopKeyPair | null = null;
// In-flight guard: concurrent callers during app init all share the same promise
// so generateKeyPair is called exactly once even if getDpopKeyPair is awaited in parallel.
let _inFlight: Promise<DpopKeyPair> | null = null;

function _save(privateJwk: string, publicJwk: string): Promise<unknown> {
  return Promise.all([
    SecureStore.setItemAsync(DPOP_PRIVATE_KEY_KEY, privateJwk, THIS_DEVICE_ONLY),
    SecureStore.setItemAsync(DPOP_PUBLIC_KEY_KEY, publicJwk, THIS_DEVICE_ONLY),
  ]);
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
    const publicJwk: JWK  = JSON.parse(rawPublic);
    const privateKey = await importJWK(privateJwk, 'ES256') as CryptoKey;
    const jkt = await calculateJwkThumbprint(publicJwk, 'sha256');
    return { privateKey, publicJwk, jkt };
  }

  const { privateKey, publicKey } = await generateKeyPair('ES256', { extractable: true });
  const [privateJwk, publicJwk] = await Promise.all([
    exportJWK(privateKey),
    exportJWK(publicKey),
  ]);

  await _save(JSON.stringify(privateJwk), JSON.stringify(publicJwk));

  const jkt = await calculateJwkThumbprint(publicJwk, 'sha256');
  return { privateKey: privateKey as CryptoKey, publicJwk, jkt };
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
