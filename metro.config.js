// @ts-nocheck
// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");
const projectRoot = __dirname;

// Tree shaking drops unused exports (about 0.6 MB, mostly viem). Exports cover EAS builds (export:embed),
// eas update and the CI size check. The dev server is left out: it fails on a second tree-shaken bundle.
if (process.argv.some((arg) => arg === "export" || arg === "export:embed")) {
  process.env.EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH = "1";
  process.env.EXPO_UNSTABLE_TREE_SHAKING = "1";
}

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
// "import" keeps viem's crypto libraries to their ES build; without it each also loads as CommonJS (about 150 KB).
config.resolver.unstable_enablePackageExports = true;
config.resolver.unstable_conditionNames = [
  "browser",
  "import",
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
nativeWindConfig.transformerPath = path.resolve(projectRoot, "metro/nativewind-transformer.js");
module.exports = nativeWindConfig;
