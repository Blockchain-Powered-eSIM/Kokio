import React from "react";
import { Keyboard, Pressable, StyleSheet, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";
import { useToast } from "@/providers/toast-context";
import { normalizeAddressInput } from "@/features/wallet/address";
import { logger } from "@/lib/logger";
import { pasteAddressFromClipboard } from "../clipboard-address";

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 8,
    paddingVertical: 12,
    borderRadius: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginLeft: 24,
    marginRight: 20,
  },
  input: {
    width: "80%",
    marginLeft: 24,
    marginTop: 8,
    marginBottom: 8,
    fontSize: 15,
    fontFamily: "Lexend-Light",
  },
  paste: {
    position: "absolute",
    right: 20,
    bottom: 20,
  },
});

/**
 * The wallet address card on the contact forms: typed, scanned from a QR code, or pasted.
 * Accepts Base addresses only and says so in a toast otherwise.
 */
export function ContactAddressField({
  value,
  onChange,
  onScan,
}: {
  value: string;
  onChange: (address: string) => void;
  onScan: () => void;
}) {
  const colors = useColors();
  const { isDark } = useTheme();
  const { showMessage } = useToast();
  const textColor = isDark ? "white" : "#000000";

  const applyInput = (text: string) => {
    const address = normalizeAddressInput(text);
    if (address === null) {
      showMessage("Only Base addresses can be used", "error");
      return;
    }
    onChange(address);
  };

  // Both buttons close the keyboard first, so an error toast is not hidden behind it.
  const handleScan = () => {
    Keyboard.dismiss();
    onScan();
  };

  const handlePaste = async () => {
    Keyboard.dismiss();
    try {
      const address = await pasteAddressFromClipboard();
      if (!address) {
        showMessage("Clipboard is empty", "error");
        return;
      }
      applyInput(address);
    } catch (error) {
      logger.error("CLIPBOARD_PASTE_FAILED", { error });
      showMessage("Couldn't read from clipboard", "error");
    }
  };

  return (
    <ThemedView lightColor="#FFFFFF" darkColor={colors.itemBackground} style={styles.card}>
      <View style={styles.header}>
        <ThemedText lightColor="#000000" darkColor={colors.foreground}>Wallet Address</ThemedText>
        <Pressable onPress={handleScan} hitSlop={8} accessibilityRole="button" accessibilityLabel="Scan address QR code">
          <Ionicons name="scan-outline" size={24} color={textColor} />
        </Pressable>
      </View>
      <TextInput
        value={value}
        placeholder="Enter wallet address or scan QR code"
        style={[styles.input, { color: textColor }]}
        placeholderTextColor={colors.mutedForeground}
        onChangeText={applyInput}
        multiline
        numberOfLines={2}
        textAlignVertical="top"
      />
      <Pressable
        onPress={handlePaste}
        hitSlop={8}
        style={styles.paste}
        accessibilityRole="button"
        accessibilityLabel="Paste address from clipboard"
      >
        <ThemedText bold style={{ color: colors.primary }}>Paste</ThemedText>
      </Pressable>
    </ThemedView>
  );
}

export default ContactAddressField;
