import React, { type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BlurView } from "expo-blur";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 8,
    overflow: "hidden",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
  },
});

/**
 * Shows `children` only while unlocked. Locked, it blurs `placeholder` instead, so the real
 * code is never drawn, not even under the blur.
 */
export function LockedCode({
  locked,
  onUnlock,
  placeholder,
  children,
}: {
  locked: boolean;
  onUnlock: () => void;
  /** Looks like the real content, with made-up values. */
  placeholder: ReactNode;
  children: ReactNode;
}) {
  const colors = useColors();
  const { isDark } = useTheme();
  if (!locked) return <>{children}</>;
  return (
    <Pressable onPress={onUnlock} accessibilityRole="button" accessibilityLabel="Show activation code">
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {placeholder}
      </View>
      <BlurView
        intensity={40}
        tint={isDark ? "dark" : "light"}
        // Android gets a tint, like every other blur in the app: a real blur needs a BlurTargetView behind it.
        blurMethod="none"
        style={styles.overlay}
      >
        <Ionicons name="eye-off-outline" size={32} color={colors.text} />
        <Text style={[styles.label, { color: colors.text }]}>Tap to show</Text>
      </BlurView>
    </Pressable>
  );
}
