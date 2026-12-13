import { StyleSheet } from "react-native";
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
    // At least a medium button's height, so a card with a button and one with the data-remaining block line up.
    cardFooter: {
      marginTop: 8,
      minHeight: 40,
      justifyContent: "center",
    },
  });
