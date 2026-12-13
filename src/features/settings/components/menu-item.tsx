import React from "react";
import { TouchableOpacity, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ThemedText } from "@/components/themed-text";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { createStyles } from "../settings-styles";

/** An Ionicons glyph name, so a mistyped icon fails the type check instead of drawing nothing. */
export type MenuIconName = keyof typeof Ionicons.glyphMap;

export const MenuItem = ({
  title,
  iconLeft,
  iconRight,
  action,
}: {
  title: string;
  iconLeft: MenuIconName;
  iconRight: MenuIconName;
  action: (() => void) | undefined;
}) => {
  const styles = useThemedStyles(createStyles);
  return (
  <TouchableOpacity
    style={styles.menuItem}
    onPress={() => action?.()}
  >
    <View style={styles.menuItemContent}>
      <Ionicons
        name={iconLeft}
        size={24}
        color="white"
        style={styles.iconLeft}
      />
      <ThemedText style={styles.menuItemText}>
        {title}
      </ThemedText>
      <Ionicons
        name={iconRight}
        size={24}
        color="white"
        style={styles.iconRight}
      />
    </View>
  </TouchableOpacity>
  );
};
