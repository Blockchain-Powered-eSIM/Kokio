import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Clipboard from "expo-clipboard";

import { useColors } from "@/hooks/use-colors";
import { logger } from "@/lib/logger";

const styles = StyleSheet.create({
  textCopyContainer: {
    marginBottom: 12,
  },
  manualDetailsHeader: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  manualDetailsContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  manualDetailsTextContainer: {
    flex: 1,
  },
  manualDetailsText: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 4,
  },
  copyButton: {
    padding: 8,
    marginLeft: 12,
  },
});

export const TextWithCopy = ({ label, text }: {label: string, text: string}) => {
  const colors = useColors();
  const handleCopyQRData = async () => {
    try {
      await Clipboard.setStringAsync(text);
    } catch (error) {
      logger.error('CLIPBOARD_COPY_FAILED', { error });
    }
  };
  return (
    <View style={styles.textCopyContainer}>
      <Text style={[styles.manualDetailsHeader, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={styles.manualDetailsContent}>
        <View style={styles.manualDetailsTextContainer}>
          <Text style={[styles.manualDetailsText, { color: colors.text }]}>{text}</Text>
        </View>
        <TouchableOpacity style={styles.copyButton} onPress={handleCopyQRData}>
          <Ionicons name="copy-outline" size={16} color={colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
};
