// Every SecureStore and AsyncStorage key the app uses, in one place.
// Do not change a value: each one names data already saved on users' phones.

import * as SecureStore from 'expo-secure-store';

// SecureStore (Keychain / Keystore)
export const ACCOUNT_DELETED_KEY = 'kokio.account.deleted';
export const AUTH_TOKENS_KEY = 'kokio.auth.tokens';
export const CREDENTIAL_ID_KEY = 'credentialId';
export const DEVICE_UID_KEY = 'deviceUID';
export const DEVICE_WALLET_ADDRESS_KEY = 'deviceWalletAddress';
export const DPOP_PRIVATE_KEY_KEY = 'kokio.dpop.privateKey';
export const DPOP_PUBLIC_KEY_KEY = 'kokio.dpop.publicKey';
export const ESIM_ID_KEY = 'esimId';
export const PUBLIC_KEY_X_KEY = 'publicKeyX';
export const PUBLIC_KEY_Y_KEY = 'publicKeyY';
export const RAW_SALT_KEY = 'rawSalt';
export const USED_TXN_HASHES_KEY = 'usedTxnHashes';

/**
 * For what proves the sign-in belongs to this phone (the DPoP key and the tokens bound to it).
 * iOS leaves such items out of backups, so they cannot move to another phone. Android keys never leave the device.
 */
export const THIS_DEVICE_ONLY: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const userDataKey = (deviceUID: string): string => `userData-${deviceUID}`;
export const userWalletKey = (deviceUID: string): string => `userWallet-${deviceUID}`;

// AsyncStorage
export const CONTACT_IDS_KEY = 'contactIds';
export const CONTACT_KEY_PREFIX = 'contact_';
export const CUSTOM_TOKENS_KEY = 'customTokens';
export const DISMISSED_UPDATE_VERSION_KEY = 'kokio.dismissedUpdateVersion';
export const INTRO_SHOWN_KEY = 'kokio.introShown';
export const LAST_BROWSED_KEY = 'kokio.lastBrowsed';
export const PENDING_ORDERS_STORAGE_KEY = '@kokio_pending_orders';
export const SAVED_ORDER_STORAGE_KEY = 'kokio.savedOrder';
export const SERVICE_REGIONS_STORAGE_KEY = 'kokio.serviceRegions';
export const THEME_STORAGE_KEY = '@kokio_theme';
export const WALLET_VIEW_MODE_KEY = 'kokio.walletViewMode';
export const WALLET_BALANCE_HIDDEN_KEY = 'kokio.walletBalanceHidden';

export const contactKey = (contactId: string): string => `${CONTACT_KEY_PREFIX}${contactId}`;
export const purchasedEsimsKey = (deviceUID: string): string => `purchasedESIMs-${deviceUID}`;
export const walletActivityStorageKey = (deviceUID: string): string => `kokio.walletActivity.${deviceUID}`;
