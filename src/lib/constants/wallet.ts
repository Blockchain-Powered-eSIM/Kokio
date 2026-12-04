export const BASE_SEPOLIA_TESTNET = "https://sepolia.basescan.org/address";
export const BASE_SEPOLIA_TESTNET_TX = "https://sepolia.basescan.org/tx";
export const BASE_MAINNET_EXPLORER = "https://basescan.org/address";
export const BASE_MAINNET_EXPLORER_TX = "https://basescan.org/tx";

export const MAX_CONTACT_NAME_LENGTH = 24;

/** Size of every round icon on the wallet screen: Send / Receive / Deposit, tokens, transactions and contacts. */
export const WALLET_ICON_SIZE = 44;

/** A filled round icon of WALLET_ICON_SIZE; callers add the background colour. */
export const WALLET_ICON_CIRCLE = {
  width: WALLET_ICON_SIZE,
  height: WALLET_ICON_SIZE,
  borderRadius: WALLET_ICON_SIZE / 2,
  alignItems: "center",
  justifyContent: "center",
} as const;

/** How far every wallet card sits in from the screen edge. */
export const WALLET_CARD_MARGIN = 8;

export const WALLET_NOT_READY_MESSAGE = "Wallet isn't ready yet - try again in a moment";
