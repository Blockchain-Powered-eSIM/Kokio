/**
 * dpopKeystore unit tests
 *
 * Real P-256 keys from @noble/curves, checked against jose running on Node's WebCrypto as an
 * independent reference. SecureStore is an in-memory map that survives module resets, so a reset
 * stands in for a new app launch.
 */

import { calculateJwkThumbprint, exportJWK, generateKeyPair, importJWK, type JWK } from 'jose';

const mockStore: Record<string, string> = {};

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
  getItemAsync:    jest.fn((key: string)              => Promise.resolve(mockStore[key] ?? null)),
  setItemAsync:    jest.fn((key: string, val: string) => { mockStore[key] = val; return Promise.resolve(); }),
  deleteItemAsync: jest.fn((key: string)              => { delete mockStore[key]; return Promise.resolve(); }),
}));

const PRIVATE_KEY = 'kokio.dpop.privateKey';
const PUBLIC_KEY = 'kokio.dpop.publicKey';
const THIS_DEVICE_ONLY = { keychainAccessible: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY' };

/** A fresh module instance, as on a new app launch. */
function freshModule() {
  return require('../dpop-keystore') as typeof import('../dpop-keystore');
}

function privateKeyWrites(): number {
  const SecureStore = require('expo-secure-store');
  return SecureStore.setItemAsync.mock.calls.filter(([key]: [string]) => key === PRIVATE_KEY).length;
}

beforeEach(() => {
  Object.keys(mockStore).forEach((k) => delete mockStore[k]);
  jest.resetModules();
});

describe('getDpopKeyPair', () => {
  it('returns the identical object on two calls within the same session (memo)', async () => {
    const { getDpopKeyPair } = freshModule();
    const first = await getDpopKeyPair();
    expect(await getDpopKeyPair()).toBe(first);
  });

  it('generates the key only once per session even on concurrent calls', async () => {
    const { getDpopKeyPair } = freshModule();
    const pairs = await Promise.all([getDpopKeyPair(), getDpopKeyPair(), getDpopKeyPair()]);
    expect(new Set(pairs.map((pair) => pair.jkt)).size).toBe(1);
    expect(privateKeyWrites()).toBe(1);
  });

  it('persists the key pair to SecureStore on first call, kept out of backups', async () => {
    const SecureStore = require('expo-secure-store');
    await freshModule().getDpopKeyPair();
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(PRIVATE_KEY, expect.stringContaining('"d"'), THIS_DEVICE_ONLY);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(PUBLIC_KEY, expect.not.stringContaining('"d"'), THIS_DEVICE_ONLY);
  });

  it('makes a key jose accepts as P-256, with the public half matching the private one', async () => {
    const { secretKey, publicJwk } = await freshModule().getDpopKeyPair();
    const privateJwk: JWK = JSON.parse(mockStore[PRIVATE_KEY]);

    expect(secretKey).toHaveLength(32);
    expect(publicJwk).toEqual({ kty: 'EC', crv: 'P-256', x: privateJwk.x, y: privateJwk.y });
    await expect(importJWK(privateJwk, 'ES256')).resolves.toBeDefined();
    await expect(importJWK(publicJwk, 'ES256')).resolves.toBeDefined();
  });

  it('computes the same RFC 7638 thumbprint as jose', async () => {
    const { publicJwk, jkt } = await freshModule().getDpopKeyPair();
    expect(jkt).toBe(await calculateJwkThumbprint(publicJwk, 'sha256'));
  });
});

describe('a later launch', () => {
  it('restores the same key and jkt without generating a new one', async () => {
    const { jkt: first } = await freshModule().getDpopKeyPair();
    const storedPrivate = mockStore[PRIVATE_KEY];

    jest.resetModules();
    const { jkt: second } = await freshModule().getDpopKeyPair();

    expect(second).toBe(first);
    expect(mockStore[PRIVATE_KEY]).toBe(storedPrivate);
  });

  it('saves the key again as this-device-only, unchanged', async () => {
    await freshModule().getDpopKeyPair();
    const storedPrivate = mockStore[PRIVATE_KEY];
    jest.resetModules();
    const SecureStore = require('expo-secure-store');
    SecureStore.setItemAsync.mockClear();

    await freshModule().getDpopKeyPair();

    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(PRIVATE_KEY, storedPrivate, THIS_DEVICE_ONLY);
  });

  it('loads a key saved by the earlier WebCrypto build', async () => {
    const { privateKey, publicKey } = await generateKeyPair('ES256', { extractable: true });
    const privateJwk = await exportJWK(privateKey);
    const publicJwk = await exportJWK(publicKey);
    mockStore[PRIVATE_KEY] = JSON.stringify(privateJwk);
    mockStore[PUBLIC_KEY] = JSON.stringify(publicJwk);

    const pair = await freshModule().getDpopKeyPair();

    expect(pair.publicJwk).toEqual(publicJwk);
    expect(pair.jkt).toBe(await calculateJwkThumbprint(publicJwk, 'sha256'));
    expect(privateKeyWrites()).toBe(1); // only the this-device-only re-save, no new key
  });

  it('refuses a stored key that is not P-256', async () => {
    mockStore[PRIVATE_KEY] = JSON.stringify({ kty: 'EC', crv: 'P-384', d: 'AAAA', x: 'x', y: 'y' });
    mockStore[PUBLIC_KEY] = JSON.stringify({ kty: 'EC', crv: 'P-384', x: 'x', y: 'y' });
    await expect(freshModule().getDpopKeyPair()).rejects.toThrow(/P-256/);
  });
});

describe('clearDpopKeyPair', () => {
  it('causes the next call to generate a fresh key with a different jkt', async () => {
    const mod = freshModule();
    const { jkt: first } = await mod.getDpopKeyPair();
    await mod.clearDpopKeyPair();
    const { jkt: second } = await mod.getDpopKeyPair();
    expect(second).not.toBe(first);
  });

  it('removes both keys from SecureStore', async () => {
    const mod = freshModule();
    await mod.getDpopKeyPair();
    await mod.clearDpopKeyPair();
    expect(mockStore[PRIVATE_KEY]).toBeUndefined();
    expect(mockStore[PUBLIC_KEY]).toBeUndefined();
  });

  it('clearing twice is harmless', async () => {
    const mod = freshModule();
    await mod.getDpopKeyPair();
    await mod.clearDpopKeyPair();
    await expect(mod.clearDpopKeyPair()).resolves.toBeUndefined();
  });
});
