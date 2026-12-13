// Stands in for "viem/chains" (see metro.config.js), for the app and for kokio-sdk. The real entry is
// viem's CommonJS build of every chain, which bundles a second copy of viem and about 800 KB of chains
// Kokio never uses. These are the same two definitions, from the ES build the rest of viem already loads.
// Types still come from viem/chains. Add a chain here before importing it anywhere.

/* eslint-disable no-restricted-imports -- node_modules has no @/ path, and these files are not in viem's exports. */

// @ts-expect-error viem ships no types beside its ES build files; callers are typed through "viem/chains".
export { base } from '../../../node_modules/viem/_esm/chains/definitions/base.js';
// @ts-expect-error same as above.
export { baseSepolia } from '../../../node_modules/viem/_esm/chains/definitions/baseSepolia.js';
