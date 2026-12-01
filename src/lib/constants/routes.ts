export const ROUTE_NAMES = {
  HOME:                   "index",
  SHOP:                   "(shop)",
  CHECKOUT:               "checkout/[id]",
  COVERAGE:               "coverage",
  PRIVACY_POLICY:         "privacy-policy",
  REFER_AND_EARN:         "refer-and-earn",
  WALLET:                 "(wallet)",
  ORDERS:                 "orders",
  SETTINGS:               "settings",
  BY_COUNTRY:             "country/[id]",
  BY_REGION:              "region/[id]",
  MULTI_COUNTRY:          "multi-country",
  INSTALLATION:          "installation",
  OFFLINE:                "offline",
  CONTACTS:               "(contacts)",
  CONTACTS_SCREEN:        "contactsScreen",
  ADD_CONTACTS_SCREEN:    "add-contact",
  QR_CODE_SCREEN:         "qr-code",
  CONTACT_DETAILS:        "contact-details",
  EDIT_CONTACT:           "edit-contact",
  SEND_TO_CONTACT:        "send-to-contact",
  CONTACT_TRANSACTIONS:   "contact-transactions",
  CREATE_WALLET:          "create-wallet",
  ESIM_WALLET:            "esim-wallet",
  ESIM_WALLETS:           "esim-wallets",
  TOKENS:                 "tokens",
  TRANSACTIONS:           "transactions",
  TRANSACTION_DETAILS:    "transaction-details",
  WELCOME_BACK:           "welcome-back",
} as const;

export type RouteName = (typeof ROUTE_NAMES)[keyof typeof ROUTE_NAMES];

/** Transaction details `from` params, which decide where its back button goes. Without one it is the transaction list. */
export const TRANSACTION_FROM_SEND = "send";
export const TRANSACTION_FROM_CONTACT = "contact";

/** Settings `view` param that opens Contact Support. */
export const CONTACT_SUPPORT_VIEW = "contact";

export const TAB_BAR_ENABLED_ROUTES: string[] = [
  ROUTE_NAMES.HOME,
  ROUTE_NAMES.SHOP,
  `${ROUTE_NAMES.SHOP}/${ROUTE_NAMES.HOME}`,
  `${ROUTE_NAMES.SHOP}/${ROUTE_NAMES.HOME}/Countries`,
  `${ROUTE_NAMES.SHOP}/${ROUTE_NAMES.HOME}/Regions`,
  `${ROUTE_NAMES.SHOP}/${ROUTE_NAMES.HOME}/Global`,
  ROUTE_NAMES.WALLET,
  ROUTE_NAMES.ORDERS,
  `${ROUTE_NAMES.ORDERS}/${ROUTE_NAMES.HOME}`,
  ROUTE_NAMES.SETTINGS,
  `${ROUTE_NAMES.WALLET}/${ROUTE_NAMES.HOME}`,
];
