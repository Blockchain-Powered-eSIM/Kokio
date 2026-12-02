import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import type { Palette } from "@/theme/colors";
import { useColors } from "@/hooks/use-colors";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";
import { useThemedStyles } from "@/hooks/use-themed-styles";

const MONO = Platform.OS === "ios" ? "Menlo" : "monospace";

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 12,
    },
    rowLabel: {
      fontSize: 14,
      color: colors.inactive,
    },
    rowValue: {
      flexShrink: 1,
      fontSize: 14,
      fontWeight: "500",
      color: colors.text,
      textAlign: "right",
    },
    body: {
      flex: 1,
    },
    copyLabel: {
      fontSize: 12,
      color: colors.inactive,
      marginBottom: 4,
    },
    copyValueRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    copyValue: {
      fontSize: 13,
      lineHeight: 19,
      paddingTop: 2,
      color: colors.text,
      fontFamily: MONO,
    },
    inlineRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 8,
    },
    inlineValue: {
      fontSize: 13,
      lineHeight: 19,
      paddingTop: 2,
      color: colors.text,
    },
    meta: {
      fontSize: 12,
      color: colors.inactive,
      marginTop: 2,
    },
  });

export const InfoRow = ({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
    </View>
  );
};

/** A title with a smaller line under it. */
export const TitleRow = ({ title, meta }: { title: string; meta: string }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <View style={styles.body}>
        <Text style={[styles.rowValue, { textAlign: "left" }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
    </View>
  );
};

export const LinkRow = ({ label, onPress }: { label: string; onPress: () => void }) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.row}
      accessibilityRole="link"
      accessibilityLabel={`Open ${label.toLowerCase()}`}
    >
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Text style={[styles.rowValue, { color: colors.link }]}>View</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.link} />
      </View>
    </TouchableOpacity>
  );
};

export const CopyRow = ({
  label,
  value,
  displayValue,
  valueColor,
  variant = "card",
  confirm,
}: {
  label: string;
  value: string;
  /** Shown in place of `value`; `value` is still what gets copied. */
  displayValue?: string;
  valueColor?: string;
  /** "inline" sits directly on a surface without the card's row padding. */
  variant?: "card" | "inline";
  /** Runs before copying; nothing is copied unless it resolves true. */
  confirm?: () => Promise<boolean>;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { copied, copy } = useCopyFeedback();
  const inline = variant === "inline";
  const handlePress = async () => {
    if (confirm && !(await confirm())) return;
    copy(value);
  };
  return (
    <TouchableOpacity
      onPress={handlePress}
      style={inline ? styles.inlineRow : styles.row}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Copy ${label}`}
    >
      <View style={styles.body}>
        <Text style={styles.copyLabel}>{label}</Text>
        <View style={styles.copyValueRow}>
          <Text
            style={[
              inline ? styles.inlineValue : styles.copyValue,
              styles.body,
              valueColor ? { color: valueColor } : null,
            ]}
            numberOfLines={2}
          >
            {displayValue ?? value}
          </Text>
          <Ionicons
            name={copied ? "checkmark-circle" : "copy-outline"}
            size={18}
            color={copied ? colors.success : colors.mutedForeground}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};
