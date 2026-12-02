export const Colors = {
  light: {
    text: "#1A3D4F",           // deep navy
    background: "#A8D8E8",     // sky blue — app bg
    tint: "#2A8FA0",
    icon: "#2A8FA0",
    tabIconDefault: "#7ABCCC",
    tabIconSelected: "#2A8FA0",
    headerText: "#4A8090",
    foreground: "#4A8090",     // slate — secondary text
    card: "#FFFFFF",           // white — main cards
    cardForeground: "#1A3D4F",
    popover: "#FFFFFF",
    popoverForeground: "#1A3D4F",
    primary: "#2A8FA0",        // deep teal
    primaryForeground: "#FFFFFF",
    secondary: "#E8614A",      // coral — CTA
    secondaryForeground: "#FFFFFF",
    muted: "#C5E8F2",          // sky muted
    mutedForeground: "#7ABCCC",
    accent: "#2A8FA0",         // deep teal — icons/active
    accentForeground: "#FFFFFF",
    destructive: "#FF453A",
    destructiveForeground: "#FFFFFF",
    border: "#C5E8F2",
    input: "#EEF8FC",          // cloud white — inputs
    ring: "#2A8FA0",
    inactive: "#9BA1A6",
  },

  dark: {
    text: "white",
    background: "#000",
    tint: "#fff",
    headerText:  "#9BA1A6",
    icon: "#9BA1A6",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: "#fff",
    highlight: "#FFCC00",
    secondaryBackground: "#242427",
    inactive: "#777777",
    foreground: "#AEAEB2",
    card: "#FFD60A",
    cardForeground: "#000000",
    goldenYellow: "#FFAF01",
    popover: "#242427",
    popoverForeground: "#E5E5EA",
    primary: "#FF9F0A",
    primaryForeground: "#000000",
    secondary: "#FFD60A",
    secondaryForeground: "#000000",
    muted: "#46464B",
    mutedForeground: "#AEAEB2",
    accent: "#767680",
    accentForeground: "#8E8E93",
    destructive: "#FF453A",
    destructiveForeground: "#ffffff",
    border: "#3A3A3C",
    input: "#46464B",
    ring: "#006FEE",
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
  inputBackground: "#7676803D",
  surface: "#1a1a1a",
  surfaceElevated: "#2a2a2a",
  skeletonBase: "#5C5C61",
  skeletonHighlight: "#E0E0E0",
  shopCta: "#FFAF01",               // dark: keeps current goldenYellow
  commitButton: "#FFD60A",          // dark: bright yellow for Pay, Send and sign-in buttons
  walletModalBackground: "rgba(60, 60, 60, 0.9)", // dark: same as modalBackground
  ctaBackground: "#FFAF01",         // dark: goldenYellow/shopCta (deliberately muted yellow, distinct from brighter #FFD60A)
  ctaForeground: "#000000",         // dark: black text/icon, matching the commit buttons (commitButton bg + cardForeground text)
  walletAccent: "#FFCC00",          // dark: yellow accent for wallet icons/borders (matches highlight)
  topup: "#003A8C",                 // dark: dark blue, readable on the yellow card
};

export const LIGHT_TOKENS = {
  ...Colors.light,
  ...EXTRA_TOKENS,
  headerText: Colors.light.text,    // override inherited #4A8090 (too low-contrast on sky-blue background)
  background: "#A8D8E8",
  inputBackground: "#EEF8FC",
  surface: "#EEF8FC",
  surfaceElevated: "#FFFFFF",
  skeletonBase: "#C5E8F2",
  skeletonHighlight: "#EEF8FC",
  destructive: "#FF453A",
  secondaryBackground: "#FFFFFF",   // white tab bar
  goldenYellow: "#E8614A",          // coral — no yellow in light theme
  shopCta: "#7ABCCC",               // light: muted sky blue
  commitButton: "#E8614A",          // light: coral for Pay, Send and sign-in buttons
  cardForeground: "#1A3D4F",
  highlight: "#E8614A",             // coral active tab tint
  inactive: "#7ABCCC",
  link: "#2A8FA0",
  gradientDark: "#FFFFFF",          // wallet card gradient start: white → sky
  modalBackground: "rgba(255, 255, 255, 0.95)",
  walletModalBackground: "rgba(168, 216, 232, 0.75)",
  contentBackground: "#FFFFFF",
  itemBackground: "#FFFFFF",
  sheetBackground: "rgba(255, 255, 255, 0.95)",
  topup: EXTRA_TOKENS.info,
  ctaBackground: Colors.light.primary,  // light: solid-CTA buttons stay on-brand teal
  ctaForeground: Colors.light.primaryForeground,
  walletAccent: Colors.light.primary,    // light: same teal used elsewhere (no yellow in light theme)
};

export type Palette = typeof DARK_TOKENS & typeof LIGHT_TOKENS;
export let isDarkTheme = true;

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

// NOTE: This export is not used anywhere in the codebase
// Edit this note if this changes
// export const globalStyles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: Theme.colors.background,
//     padding: 10,
//     paddingTop: 20,
//     paddingBottom: 40,
//   },
//   list: {
//     backgroundColor: Theme.colors.secondaryBackground,
//     borderRadius: 25,
//     maxHeight: "auto",
//     padding: 10,
//     paddingTop: 20,
//     paddingBottom: 40,
//   },
//   menuItem: {
//     padding: 16,
//   },
//   menuItemContent: {
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   menuItemText: {
//     color: Colors.dark.text,
//     fontSize: 16,
//     fontWeight: "500",
//     flex: 1,
//   },
//   iconLeft: {
//     marginRight: 16,
//   },
//   iconRight: {
//     marginLeft: 16,
//   },
//   tabBar: {
//     backgroundColor: Theme.colors.secondaryBackground,
//     borderTopColor: Theme.colors.secondaryBackground,
//   },
// });
