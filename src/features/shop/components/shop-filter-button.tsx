import { Pressable, StyleSheet, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Theme } from "@/theme/colors";
import type { Palette } from "@/theme/colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";

const ICON_SIZE = 24;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    button: {
      borderRadius: Theme.spacing.sm,
      alignItems: "center",
      justifyContent: "center",
    },
    badge: {
      position: "absolute",
      top: 6,
      right: 6,
      width: 9,
      height: 9,
      borderRadius: 5,
      backgroundColor: colors.highlight,
    },
  });

const ShopFilterButton = ({
  isActive,
  onPress,
  size = 44,
}: {
  isActive: boolean;
  onPress: () => void;
  /** 44 inside the search bar; navigation bars pass the header button size so the iOS glass stays round. */
  size?: number;
}) => {
  const styles = useThemedStyles(createStyles);
  const foreground = useColors().foreground;

  return (
    <Pressable
      onPress={onPress}
      hitSlop={(44 - size) / 2}
      style={[styles.button, { width: size, height: size }]}
      accessibilityRole="button"
      accessibilityLabel="Filter plans"
    >
      <Ionicons name="options-outline" size={ICON_SIZE} color={foreground} />
      {isActive && <View style={styles.badge} />}
    </Pressable>
  );
};

export default ShopFilterButton;
