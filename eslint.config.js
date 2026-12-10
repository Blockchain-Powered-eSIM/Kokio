// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

// Import boundaries. Shared code (lib, components, hooks) must never depend on
// a feature or a route, so dependencies only point from app towards lib.
const NO_DEEP_RELATIVE = {
  regex: "^\\.\\./\\.\\./",
  message: "Use an @/ import instead of climbing two or more folders.",
};
const NO_APP = {
  group: ["@/app", "@/app/*"],
  message: "Routes in app/ are entry points only. Import the screen from its feature instead.",
};
const NO_FEATURES = {
  group: ["@/features/*"],
  message: "Shared code must not depend on a feature.",
};
const NO_REACT_LAYERS = {
  group: ["@/providers/*", "@/components/*", "@/hooks/*"],
  message: "lib/ holds plain code with no React layer above it.",
};
const restrictImports = (...patterns) => ({
  "no-restricted-imports": ["error", { patterns }],
});

// Everything that makes the wallet sign. Only send-user-operation.ts may, because it
// checks the calls first. Add any new SDK method that sends or signs.
const SIGNING_METHODS = [
  // viem clients and accounts
  "sendUserOperation", "sendTransaction", "sendCalls", "writeContract", "signUserOperation", "signMessage",
  "signTypedData",
  // kokio-sdk device wallet
  "addDeposit", "addESIMWallet", "deployAndBindESIMWallet", "removeESIMWallet", "toggleAccessToFunds",
  "transferOwnership", "withdrawDepositTo",
  // kokio-sdk eSIM wallet, factories and registry
  "acceptOwnershipTransfer", "acceptAndBindESIMWallet", "buyDataBundleWithToken", "buyDataBundleWithTransfer",
  "setAdminAllowanceUSDCents", "requestTransferOwnership", "sendETHToDeviceWallet", "sendTokenToDeviceWallet",
  "setPriceCapUSDCents", "createAccountWithEOA", "deployESIMWalletWithUserOp", "bindESIMWallet",
  "toggleESIMWalletStandbyStatus",
].join("|");
const SIGNING_MESSAGE = "Send through sendAndConfirmUserOperation, which checks the calls before the passkey prompt.";
const restrictSigning = {
  "no-restricted-syntax": [
    "error",
    { selector: `MemberExpression[property.name=/^(${SIGNING_METHODS})$/]`, message: SIGNING_MESSAGE },
    { selector: `MemberExpression[property.value=/^(${SIGNING_METHODS})$/]`, message: SIGNING_MESSAGE },
    { selector: `ObjectPattern > Property[key.name=/^(${SIGNING_METHODS})$/]`, message: SIGNING_MESSAGE },
  ],
};

// Every folder and file under src/ is kebab-case. Expo Router's own names are
// allowed: (group) and [param] folders, _layout, +not-found and +html.
const KEBAB = "[a-z0-9]+(?:-[a-z0-9]+)*";
const FOLDER_NAME = new RegExp(`^(?:${KEBAB}|\\(${KEBAB}\\)|\\[(?:\\.\\.\\.)?${KEBAB}\\]|__tests__)$`);
const FILE_NAME = new RegExp(
  `^(?:${KEBAB}|_layout|\\+not-found|\\+html|\\[(?:\\.\\.\\.)?${KEBAB}\\])` +
    `(?:\\.(?:native|ios|android|web|d|test))?\\.(?:ts|tsx|js)$`,
);
const fileNamesPlugin = {
  rules: {
    "kebab-case": {
      meta: { type: "suggestion", schema: [] },
      create(context) {
        const parts = context.filename.split(/[\\/]/);
        const src = parts.lastIndexOf("src");
        if (src === -1) return {};
        const folders = parts.slice(src + 1, -1);
        const file = parts[parts.length - 1];
        const bad = [...folders.filter((f) => !FOLDER_NAME.test(f)), ...(FILE_NAME.test(file) ? [] : [file])];
        return {
          Program(node) {
            for (const name of bad) {
              context.report({ node, message: `"${name}" is not kebab-case.` });
            }
          },
        };
      },
    },
  },
};

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", "**/__tests__/**/*.ts", ".expo/*"],
  },
  {
    files: ["jest.setup.js"],
    languageOptions: { globals: { jest: "readonly" } },
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["src/**/*.ts", "src/**/*.tsx", "src/**/*.js"],
    plugins: { "file-names": fileNamesPlugin },
    rules: { "file-names/kebab-case": "error" },
  },
  {
    files: ["src/**/*.ts", "src/**/*.tsx", "src/**/*.js"],
    ignores: ["src/lib/chain/send-user-operation.ts"],
    rules: restrictSigning,
  },
  // Later entries replace the rule's options for their files, so each one
  // lists every pattern that applies to it.
  {
    files: ["src/**/*.ts", "src/**/*.tsx"],
    rules: restrictImports(NO_DEEP_RELATIVE, NO_APP),
  },
  {
    files: ["src/app/**/*.ts", "src/app/**/*.tsx"],
    rules: restrictImports(NO_DEEP_RELATIVE),
  },
  {
    files: ["src/components/**/*.tsx", "src/hooks/**/*.ts", "src/hooks/**/*.tsx"],
    rules: restrictImports(NO_DEEP_RELATIVE, NO_APP, NO_FEATURES),
  },
  {
    files: ["src/lib/**/*.ts", "src/lib/**/*.tsx"],
    rules: restrictImports(NO_DEEP_RELATIVE, NO_APP, NO_FEATURES, NO_REACT_LAYERS),
  },
]);
