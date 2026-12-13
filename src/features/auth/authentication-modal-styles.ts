import { StyleSheet } from "react-native";
import type { Palette } from "@/theme/colors";

// Same look as the app update popup: mascot, a small Kokio label, then the title as the largest text.
export const createStyles = (colors: Palette) =>
  StyleSheet.create({
    sheetBackground: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
    },
    sheetContent: {
      alignItems: "center",
      flex: 1,
      paddingTop: 32,
      paddingHorizontal: 24,
    },
    brand: {
      marginTop: 4,
      fontFamily: "Lexend-SemiBold",
      fontSize: 18,
      lineHeight: 24,
      color: colors.text,
    },
    title: {
      marginTop: 16,
      fontFamily: "Lexend-SemiBold",
      fontSize: 22,
      lineHeight: 28,
      textAlign: "center",
      color: colors.text,
    },
    body: {
      marginTop: 8,
      textAlign: "center",
      color: colors.foreground,
      lineHeight: 22,
    },
    // Takes the buttons' place while signing in, at their height, so the popup does not jump.
    loadingContainer: {
      width: "100%",
      marginTop: 28,
      minHeight: 56,
      alignItems: "center",
      justifyContent: "center",
    },
    loadingText: {
      fontSize: 13,
      fontWeight: "300",
      fontFamily: "Lexend-Light",
    },
    // Secondary to the buttons above it: smaller, but still a 44pt tap target.
    cancel: {
      minHeight: 44,
      justifyContent: "center",
      marginTop: 4,
    },
    cancelText: {
      color: colors.foreground,
      fontSize: 14,
      fontWeight: "600",
    },
    errorText: {
      fontSize: 13,
      color: colors.destructive,
      fontFamily: "Lexend-Light",
      textAlign: "center",
      marginTop: 12,
      paddingHorizontal: 24,
    },
    // New User above Existing User, both full width like Log In.
    buttonStack: {
      width: "100%",
      marginTop: 28,
      gap: 12,
    },
    loginButtonRow: {
      width: "100%",
      marginTop: 28,
    },
  });
