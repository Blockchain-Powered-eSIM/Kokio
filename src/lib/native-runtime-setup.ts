// React Native has no TextDecoder (viem needs it). URL and URLSearchParams need no polyfill: Expo's
// runtime installs a full WHATWG version, which the auth and HTTP clients rely on for DPoP URL origins.
import "fast-text-encoding";
import { install as installQuickCrypto } from "react-native-quick-crypto";

// index.js is not used when "main" = "expo-router/entry", so native shims
// need to be initialized from the root layout on native platforms.
installQuickCrypto();
