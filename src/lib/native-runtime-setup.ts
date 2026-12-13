// React Native has no TextDecoder (viem needs it). URL and URLSearchParams need no polyfill: Expo's
// runtime installs a full WHATWG version, which the auth and HTTP clients rely on for DPoP URL origins.
// crypto.getRandomValues comes from react-native-get-random-values, imported first in the root layout.
// Nothing needs WebCrypto: DPoP signs with @noble/curves (lib/auth/dpop-keystore.ts, dpop-proof.ts).
import "fast-text-encoding";
