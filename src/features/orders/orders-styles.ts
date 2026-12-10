import { StyleSheet } from "react-native";
import { Theme, type Palette } from "@/theme/colors";

// Shared by the orders screen and its cards.
export const createStyles = (colors: Palette) => StyleSheet.create({
    container: {
      flex: 1,
      padding: 10,
      paddingTop: 10,
      paddingBottom: 0,
    },
    orderCardWrapper: {
      marginBottom: 4,
    },
    orderMeta: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 8,
      marginTop: 4,
    },
    fallbackCard: {
      borderRadius: 21,
      padding: 16,
      gap: 8,
      // Same gap above as ESIMItem, so every card sits equally far from what is above it.
      marginTop: Theme.spacing.lg,
    },
    // Same size as the name on the other cards.
    fallbackTitle: {
      color: colors.cardForeground,
      fontSize: 20,
      fontWeight: "700",
    },
    orderStatusBadge: {
      borderRadius: 8,
      paddingVertical: 3,
      paddingHorizontal: 8,
    },
    orderStatusText: {
      fontSize: 11,
      fontWeight: "600",
      textTransform: "uppercase",
    },
    emptyText: {
      color: colors.text,
      fontSize: 15,
      lineHeight: 24,
      opacity: 0.9,
      textAlign: "center",
      marginTop: 32,
    },
    refreshHint: {
      color: colors.pageMutedForeground,
      fontSize: 12,
      textAlign: "center",
      marginTop: 24,
      marginBottom: 12,
    },
    detailSection: {
      borderTopWidth: StyleSheet.hairlineWidth,
      marginTop: 12,
      paddingTop: 8,
    },
    summaryRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 6,
    },
    summaryLabel: {
      fontSize: 13,
    },
    summaryValue: {
      fontSize: 13,
      fontWeight: "600",
    },
    usageBar: {
      marginTop: -2,
      marginBottom: 6,
    },
    actionRow: {
      alignSelf: "stretch",
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 8,
      marginTop: 4,
    },
    sectionHeader: {
      fontSize: 12,
      fontWeight: "600",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      marginHorizontal: 4,
      marginTop: 4,
      // Takes back part of the gap every card has above it.
      marginBottom: -Theme.spacing.sm,
    },
    // Sets History apart from the processing card above it.
    historyHeader: {
      marginTop: Theme.spacing.lg,
    },
  });
