import { Platform } from "react-native";

export const RADIO_KEYS = {
  E_SIM_WALLET: "E_SIM_WALLET",
  CREDIT_CARD: "CREDIT_CARD",
  APPLE_PAY: "APPLE_PAY",
  // EXTERNAL_WALLET: "EXTERNAL_WALLET", // not fully working yet
  EXTERNAL_WALLET_BROWSER: "EXTERNAL_WALLET_BROWSER",
} as const;

// Must also be whitelisted by the backend's payment adapter.
export const DEVICE_WALLET_PAYMENT_ASSETS = ["USDC", "USDT", "DAI"] as const;

// __DEV__-only; useWalletTokens.ts gates this the same way.
export const DEV_DEVICE_WALLET_PAYMENT_ASSETS = ["USDCt"] as const;

export type DeviceWalletPaymentAsset =
  | (typeof DEVICE_WALLET_PAYMENT_ASSETS)[number]
  | (typeof DEV_DEVICE_WALLET_PAYMENT_ASSETS)[number];

// Dev builds pay with the test token, so start there.
export const DEFAULT_DEVICE_WALLET_PAYMENT_ASSET: DeviceWalletPaymentAsset = __DEV__ ? "USDCt" : "USDC";

// Minimum gap between two pull-to-refresh requests on the same screen.
export const PULL_REFRESH_COOLDOWN_MS = 30_000;

/** Kokio's store page for this platform. null on iOS until the App Store listing exists. */
export const STORE_URL: string | null = Platform.select({
  android: "https://play.google.com/store/apps/details?id=app.kokio.mobile",
  // Set to https://apps.apple.com/app/id<APP_ID> once the iOS app is published.
  ios: null,
  default: null,
});

export const PROMO_CODE_PATTERN = /^[A-Za-z0-9]{4,16}$/;

// Display copy for the platform biometric, e.g. "Your Kokio wallet lives on this
// phone and signs with the passkey you already use." Matches the label already
// used inline in StepUpPromptModal.
export const PASSKEY_LABEL = Platform.OS === "ios" ? "Face ID" : "Fingerprint";

export const SUPPORT_EMAIL = "contact@kokio.app";

// Store listings shared in referral invites.
export const OFFICIAL_URLS = {
  IOS: "https://apps.apple.com/app/kokio/id6799362847",
  ANDROID: "https://play.google.com/store/apps/details?id=app.kokio.mobile",
  WEBSITE: "https://kokio.app",
} as const;
