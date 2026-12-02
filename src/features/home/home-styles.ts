import { Platform, StyleSheet } from "react-native";
import type { Palette } from "@/theme/colors";

// Matches the Hero and Wallet cards' marginHorizontal (Theme.spacing.sm).
export const HOME_CARD_SPACING = 8;

// Shared by the Home sections and their cards.
export const createHomeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: {
      marginVertical: 12,
    },
    sectionTitle: {
      fontSize: 16,
      color: colors.text,
      paddingLeft: 20,
    },
    fullWidthCard: {
      marginHorizontal: HOME_CARD_SPACING,
    },
    // Lets a card stretch to the tallest card in the row, so every card is the same height.
    cardFill: {
      flexGrow: 1,
    },
    // Same height for a button and the data-remaining block, so cards in a row line up.
    cardFooter: {
      marginTop: 8,
      minHeight: 34,
      justifyContent: "center",
    },
    cardButton: {
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 18,
      borderRadius: 16,
    },
    cardButtonText: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.primaryForeground,
    },
  });

/** The primary colour blends into the dark Android card, so the button switches to the shop colour there. */
export function cardButtonColor(colors: Palette, isDark: boolean): string {
  return isDark && Platform.OS === "android" ? colors.shopCta : colors.primary;
}
