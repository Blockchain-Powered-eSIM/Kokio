// Stands in for the nine non-English "@scure/bip39/wordlists/*" files (see metro.config.js). viem and ox
// load every language's seed-phrase wordlist (about 250 KB) through their accounts barrels, but Kokio signs
// with passkeys and never uses seed phrases. Reading any of these throws, so a future use fails loudly
// instead of working with an empty list. Its test fails if app code starts using seed phrases.

export const wordlist: string[] = new Proxy([] as string[], {
  get() {
    throw new Error('Seed-phrase wordlists other than English are not bundled. See src/lib/shims/bip39-wordlists.ts.');
  },
});
