export const Colors = {
  light: {
    text: "#1A3D4F",           // deep navy
    background: "#A8D8E8",     // sky blue, app background
    tint: "#2A8FA0",
    icon: "#2A8FA0",
    tabIconDefault: "#5A95A5",
    tabIconSelected: "#2A8FA0",
    headerText: "#4A8090",
    foreground: "#437888",     // slate, secondary text; same as mutedForeground
    card: "#FFFFFF",           // white, main cards
    cardForeground: "#1A3D4F",
    popover: "#FFFFFF",
    popoverForeground: "#1A3D4F",
    primary: "#2A8FA0",        // deep teal
    primaryForeground: "#FFFFFF",
    secondary: "#E8614A",      // coral, CTA
    secondaryForeground: "#FFFFFF",
    muted: "#C5E8F2",          // sky muted
    mutedForeground: "#437888",
    accent: "#2A8FA0",         // deep teal, icons and active items
    accentForeground: "#FFFFFF",
    destructive: "#FF453A",
    destructiveForeground: "#FFFFFF",
    border: "#C5E8F2",
    input: "#EEF8FC",          // cloud white, inputs
    ring: "#2A8FA0",
    inactive: "#5A95A5",
  },

  // Grey steps, darkest first: page #000000, cards and sheets #1C1C1E, rows in sheets and
  // centred popups #2C2C2E, inputs, icon circles and disabled #3A3A3C, skeleton highlight #48484A.
  dark: {
    text: "#FFFFFF",
    background: "#000000",
    tint: "#fff",
    headerText: "#AEAEB2",
    icon: "#9BA1A6",
    tabIconDefault: "#8E8E93",
    tabIconSelected: "#fff",
    highlight: "#FFD60A",
    secondaryBackground: "#1C1C1E",
    inactive: "#8E8E93",
    foreground: "#98989F",
    card: "#1C1C1E",
    cardForeground: "#FFFFFF",
    goldenYellow: "#FFAF01",
    popover: "#2C2C2E",
    popoverForeground: "#FFFFFF",
    primary: "#FFAF01",
    primaryForeground: "#000000",
    secondary: "#FFD60A",
    secondaryForeground: "#000000",
    muted: "#38383A",
    mutedForeground: "#98989F",
    accent: "#FFAF01",
    accentForeground: "#000000",
    destructive: "#FF453A",
    destructiveForeground: "#ffffff",
    border: "#38383A",
    input: "#3A3A3C",
    ring: "#FFAF01",
    success: "#30D158",
  },
};

const EXTRA_TOKENS = {
  highlight: "#FFCC00",
  inactive: "#777777",
  success: "#30D158",
  successBackground: "rgba(48, 209, 88, 0.12)",
  destructiveBackground: "rgba(255, 69, 58, 0.12)",
  overlay: "rgba(0, 0, 0, 0.5)",
  overlayMedium: "rgba(0, 0, 0, 0.6)",
  overlayDark: "rgba(0, 0, 0, 0.7)",
  handle: "rgba(60, 60, 67, 0.2)",
  handleArrow: "rgba(60, 60, 67, 0.8)",
  info: "#64D2FF",
  link: "#4A9EFF",
  gradientDark: "#404040",
  modalBackground: "rgba(60, 60, 60, 0.9)",
  contentBackground: "rgba(100, 100, 100, 0.9)",
  itemBackground: "#1c1c1e",
  warning: "#FF9500",
  pink: "#FF2D55",
  systemBlue: "#007AFF",
  sheetBackground: "rgba(37, 37, 37, 0.95)",
};

export const DARK_TOKENS = {
  ...Colors.dark,
  ...EXTRA_TOKENS,
  background: "#000000",
  highlight: "#FFD60A",
  inactive: "#8E8E93",
  info: "#64D2FF",
  link: "#FFAF01",
  // Secondary text and links straight on the page, not on a card.
  pageMutedForeground: "#98989F",
  pageLink: "#FFAF01",
  // Cards sit one grey step above the black page, so a hairline edge keeps them apart.
  cardBorder: "#38383A",
  inputBackground: "#3A3A3C",
  surface: "#2C2C2E",               // rows inside sheets
  surfaceElevated: "#3A3A3C",       // icon circles inside those rows
  contentBackground: "#2C2C2E",
  sheetBackground: "rgba(28, 28, 30, 0.96)",
  modalBackground: "rgba(44, 44, 46, 0.96)", // centred popups
  walletModalBackground: "rgba(28, 28, 30, 0.96)",
  skeletonBase: "#3A3A3C",
  skeletonHighlight: "#48484A",
  disabledBackground: "#3A3A3C",
  disabledForeground: "#8E8E93",
  handle: "rgba(235, 235, 245, 0.3)",
  handleArrow: "rgba(235, 235, 245, 0.6)",
  flagOutline: "rgba(255, 255, 255, 0.16)",
  // Two yellows only: amber for actions and links, bright yellow for Pay, the active tab and highlights.
  shopCta: "transparent",           // View is an amber outline, so it stays quieter than Pay
  shopCtaBorder: "#FFAF01",
  shopCtaForeground: "#FFAF01",
  commitButton: "#FFD60A",
  commitForeground: "#000000",
  ctaBackground: "#FFAF01",
  ctaForeground: "#000000",
  walletAccent: "#FFD60A",
  topup: "#64D2FF",
  // Order status text.
  statusSuccess: "#22C55E",
  statusWarning: "#F59E0B",
  statusDanger: "#EF4444",
  statusNeutral: "#8E8E93",
};

export const LIGHT_TOKENS = {
  ...Colors.light,
  ...EXTRA_TOKENS,
  headerText: Colors.light.text,    // override inherited #4A8090 (too low-contrast on sky-blue background)
  background: "#A8D8E8",
  cardBorder: "transparent",
  inputBackground: "#EEF8FC",
  surface: "#EEF8FC",
  surfaceElevated: "#FFFFFF",
  skeletonBase: "#C5E8F2",
  skeletonHighlight: "#EEF8FC",
  disabledBackground: "#E4E9EB",
  disabledForeground: "#7D8C92",
  flagOutline: "rgba(0, 0, 0, 0.15)",
  destructive: "#FF453A",
  secondaryBackground: "#FFFFFF",   // white tab bar
  goldenYellow: "#E8614A",          // coral, as the light theme has no yellow
  shopCta: "#7ABCCC",               // light: muted sky blue
  shopCtaBorder: "#7ABCCC",
  shopCtaForeground: "#1A3D4F",
  commitButton: "#E8614A",          // light: coral for Pay, Send and sign-in buttons
  commitForeground: "#1A3D4F",
  cardForeground: "#1A3D4F",
  highlight: "#E8614A",             // coral active tab tint
  inactive: "#5A95A5",
  link: "#1F7685",
  // Muted greys and teal are too faint on the sky-blue page, so text there stays navy.
  pageMutedForeground: "#1A3D4F",
  pageLink: "#1A3D4F",
  // Darker than the dark theme's values so they stay readable as text on white.
  success: "#16763A",
  info: "#1572A0",
  gradientDark: "#FFFFFF",          // wallet card gradient start: white → sky
  modalBackground: "rgba(255, 255, 255, 0.95)",
  walletModalBackground: "rgba(168, 216, 232, 0.75)",
  contentBackground: "#FFFFFF",
  itemBackground: "#FFFFFF",
  sheetBackground: "rgba(255, 255, 255, 0.95)",
  topup: "#1572A0",
  // Order status text, darker than the dark theme's so it stays readable on white.
  statusSuccess: "#16763A",
  statusWarning: "#B45309",
  statusDanger: "#B91C1C",
  statusNeutral: "#6B7280",
  ctaBackground: Colors.light.primary,  // light: solid-CTA buttons stay on-brand teal
  ctaForeground: Colors.light.primaryForeground,
  walletAccent: Colors.light.primary,    // light: same teal used elsewhere (no yellow in light theme)
};

export type Palette = typeof DARK_TOKENS & typeof LIGHT_TOKENS;

export const Theme = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    md_l: 20,
    lg: 24,
    xl: 32,
  },
  borderRadius: {
    small: 4,
    medium: 8,
    large: 16,
  },
};
