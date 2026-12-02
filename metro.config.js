// @ts-nocheck
// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");
const projectRoot = __dirname;

// Add aliases for file-system import based modules
const ALIASES = {
  "@noble/hashes/crypto": path.resolve(
    projectRoot,
    "node_modules/@noble/hashes/crypto.js"
  ),
  // Only the icons the MoonPay/Helio checkout uses, instead of the whole 2.1 MB set.
  "lucide-react-native": path.resolve(projectRoot, "src/lib/shims/lucide-icons.ts"),
  // These two would load viem's CommonJS build next to the ES build "viem" itself loads, a second copy
  // of viem (about 1.3 MB). Point both at the ES build, and keep only the Base chains.
  "viem/chains": path.resolve(projectRoot, "src/lib/shims/viem-chains.ts"),
  "viem/account-abstraction": path.resolve(projectRoot, "node_modules/viem/_esm/account-abstraction/index.js"),
  // Only needed for SVG logos inside QR codes, which the app does not use (about 520 KB of CSS parser).
  "react-native-svg/css": path.resolve(projectRoot, "src/lib/shims/react-native-svg-css.ts"),
  // Seed-phrase wordlists viem and ox load but the passkey-only app never uses (about 250 KB).
  ...Object.fromEntries(
    ["czech", "french", "italian", "japanese", "korean", "portuguese", "simplified-chinese", "spanish", "traditional-chinese"]
      .map((language) => [`@scure/bip39/wordlists/${language}`, path.resolve(projectRoot, "src/lib/shims/bip39-wordlists.ts")]),
  ),
};

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// The following code ensures we have the necessary
// shims for crypto built into our project
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  crypto: require.resolve("react-native-quick-crypto"),
  stream: require.resolve("stream-browserify"),
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (ALIASES[moduleName]) {
    return {
      filePath: ALIASES[moduleName],
      type: "sourceFile",
    };
  }
  return context.resolveRequest(context, moduleName, platform);
};

// Resolve packages through their package.json "exports" field. Several dependencies rely on it.
config.resolver.unstable_enablePackageExports = true;
config.resolver.unstable_conditionNames = [
  "browser",
  "require",
  "react-native",
];
config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: true,
    inlineRequires: true,
  },
});

const nativeWindConfig = withNativeWind(config, { input: "./global.css" });
nativeWindConfig.resolver.sourceExts = [
  ...nativeWindConfig.resolver.sourceExts,
  "mjs",
];
module.exports = nativeWindConfig;
