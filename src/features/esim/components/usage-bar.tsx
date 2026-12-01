import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import type { ESimUsage } from "@/lib/api/bff/esim";

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: {
    height: 8,
    borderRadius: 4,
  },
});

/** Data left as a bar: green above 40%, amber above 15%, red below. Nothing for unlimited or unknown data. */
export const UsageBar = ({ usage, style }: { usage: ESimUsage | undefined; style?: StyleProp<ViewStyle> }) => {
  const colors = useColors();
  if (!usage || usage.isUnlimited || usage.remaining == null || usage.total == null) return null;

  const ratio = usage.remaining && usage.total ? usage.remaining / usage.total : null;
  const color =
    ratio == null
      ? colors.primary
      : ratio > 0.4
        ? colors.success
        : ratio > 0.15
          ? colors.warning
          : colors.destructive;

  return (
    <View style={[styles.track, { backgroundColor: colors.muted }, style]}>
      <View style={[styles.fill, { width: `${Math.min(100, (ratio ?? 0) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
};
