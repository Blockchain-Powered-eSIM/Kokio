import React, { Children, Fragment } from "react";
import { StyleSheet, Text, TouchableOpacity, View, type StyleProp, type ViewStyle } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import type { Palette } from "@/theme/colors";
import { useColors } from "@/hooks/use-colors";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useTheme } from "@/providers/theme-context";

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
      color: colors.mutedForeground,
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
    // Info and copy rows share the label and value styles, so a card mixing them reads as one list.
    stackedLabel: {
      fontSize: 12,
      color: colors.mutedForeground,
      marginBottom: 4,
    },
    stackedValue: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: "500",
      color: colors.text,
    },
    copyValueRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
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
      color: colors.mutedForeground,
      marginTop: 2,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: "600",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      color: colors.mutedForeground,
      marginBottom: 8,
      marginLeft: 4,
    },
    card: {
      borderRadius: 16,
      backgroundColor: colors.surface,
      overflow: "hidden",
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.muted,
      marginHorizontal: 16,
    },
  });

/** A titled card holding detail rows, with a line between rows. Renders nothing when it has no rows. */
export const DetailSection = ({
  title,
  style,
  children,
}: {
  title: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { isDark } = useTheme();
  const rows = Children.toArray(children);
  if (rows.length === 0) return null;

  return (
    <View style={style}>
      <Text style={[styles.sectionTitle, !isDark && { color: colors.text }]}>{title}</Text>
      <View style={styles.card}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <View style={styles.divider} /> : null}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
};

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
      <View style={styles.body}>
        <Text style={styles.stackedLabel}>{label}</Text>
        <Text style={[styles.stackedValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
      </View>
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
}: {
  label: string;
  value: string;
  /** Shown in place of `value`; `value` is still what gets copied. */
  displayValue?: string;
  valueColor?: string;
  /** "inline" sits directly on a surface without the card's row padding. */
  variant?: "card" | "inline";
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { copied, copy } = useCopyFeedback();
  const inline = variant === "inline";
  const handlePress = () => copy(value);
  return (
    <TouchableOpacity
      onPress={handlePress}
      style={inline ? styles.inlineRow : styles.row}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Copy ${label}`}
    >
      <View style={styles.body}>
        <Text style={styles.stackedLabel}>{label}</Text>
        <View style={styles.copyValueRow}>
          <Text
            style={[
              inline ? styles.inlineValue : styles.stackedValue,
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
