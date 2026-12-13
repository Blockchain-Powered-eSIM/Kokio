import React from "react";
import {
  ActivityIndicator,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { useColors } from "@/hooks/use-colors";
import type { Palette } from "@/theme/colors";

export type ButtonSize = "large" | "medium" | "small";
/**
 * `commit` is for the one action that commits the user: Pay, Confirm & Send, Log In, Create New Account,
 * and Install eSIM after buying.
 * Keep it to those, or it stops standing out. Deleting something uses `danger`, never `commit`.
 */
export type ButtonVariant = "filled" | "outlined" | "danger" | "danger-outline" | "commit" | "plain";

// Every button is a full capsule, so the corner radius is always half the height.
const SIZES: Record<ButtonSize, { height: number; fontSize: number; iconSize: number; paddingHorizontal: number }> = {
  // 12, not 24: two large buttons side by side in a popup leave too little room for longer labels.
  large: { height: 52, fontSize: 16, iconSize: 20, paddingHorizontal: 12 },
  medium: { height: 40, fontSize: 14, iconSize: 16, paddingHorizontal: 18 },
  small: { height: 32, fontSize: 13, iconSize: 14, paddingHorizontal: 14 },
};

const OUTLINE_WIDTH = 1.5;
const LOADING_OPACITY = 0.5;

function variantColors(variant: ButtonVariant, colors: Palette, onCard: boolean, disabled: boolean) {
  // One grey for every disabled button, so it never reads as a dimmed but tappable action.
  if (disabled) {
    if (variant === "plain") return { background: "transparent", border: "transparent", content: colors.disabledForeground };
    const filled = variant !== "outlined" && variant !== "danger-outline";
    return {
      background: filled ? colors.disabledBackground : "transparent",
      border: colors.disabledBackground,
      content: colors.disabledForeground,
    };
  }
  // Text only, for a light action such as loading more, so it does not compete with the buttons around it.
  if (variant === "plain") return { background: "transparent", border: "transparent", content: colors.ctaBackground };
  if (variant === "outlined") {
    // On a card the outline takes the card's text colour, so it sits quieter than the filled action beside it.
    const outline = onCard ? colors.cardForeground : colors.ctaBackground;
    return { background: "transparent", border: outline, content: outline };
  }
  if (variant === "danger") return { background: colors.destructive, border: colors.destructive, content: colors.destructiveForeground };
  // Destructive but not the suggested choice, such as Delete account under a filled Cancel.
  if (variant === "danger-outline") return { background: "transparent", border: colors.destructive, content: colors.destructive };
  if (variant === "commit") return { background: colors.commitButton, border: colors.commitButton, content: colors.commitForeground };
  return { background: colors.ctaBackground, border: colors.ctaBackground, content: colors.ctaForeground };
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 12,
  },
  rowItem: {
    flex: 1,
  },
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: OUTLINE_WIDTH,
  },
  label: {
    fontFamily: "Lexend-SemiBold",
  },
});

interface ButtonProps {
  children: string;
  onPress?: () => void;
  /**
   * Large fills the width: for buttons side by side or stacked, Pay, Send, and the sign-in buttons. Medium fits its label
   * and is centred: for a lone action in a popup or sheet, and actions on cards. Defaults to large.
   */
  size?: ButtonSize;
  /** Defaults to filled. */
  variant?: ButtonVariant;
  /** Shown before the label, sized and coloured to match the button. */
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  /** Set when the button sits on a card rather than the screen background. */
  onCard?: boolean;
  disabled?: boolean;
  /** Swaps the icon for a spinner and blocks presses. */
  loading?: boolean;
  /** For layout only, such as margins or a different width. Colours and sizes come from `size` and `variant`. */
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** The one button style for the app: three sizes, three variants, always a capsule. */
export function Button({
  children,
  onPress,
  size = "large",
  variant = "filled",
  icon,
  onCard = false,
  disabled,
  loading,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const colors = useColors();
  const dims = SIZES[size];
  const isDisabled = !!disabled && !loading;
  const tone = variantColors(variant, colors, onCard, isDisabled);
  const isInactive = disabled || loading;

  // A press means the typing is done, so the keyboard gets out of the way of what happens next.
  const handlePress = () => {
    Keyboard.dismiss();
    onPress?.();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={isInactive}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? children}
      accessibilityState={{ disabled: !!isInactive, busy: !!loading }}
      style={[
        styles.base,
        {
          height: dims.height,
          borderRadius: dims.height / 2,
          paddingHorizontal: dims.paddingHorizontal,
          backgroundColor: tone.background,
          borderColor: tone.border,
        },
        size === "large" ? { alignSelf: "stretch" } : { alignSelf: "center" },
        loading && { opacity: LOADING_OPACITY },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size={dims.iconSize} color={tone.content} />
      ) : icon ? (
        <Ionicons name={icon} size={dims.iconSize} color={tone.content} />
      ) : null}
      {/* Shrinks instead of cutting the label when it won't fit, such as with a large system font. */}
      <Text
        style={[styles.label, { fontSize: dims.fontSize, color: tone.content }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {children}
      </Text>
    </TouchableOpacity>
  );
}

/** Buttons side by side, sharing the width equally, such as Cancel and Confirm in a popup. */
export function ButtonRow({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.row, style]}>
      {React.Children.toArray(children).map((child, index) => (
        <View key={index} style={styles.rowItem}>
          {child}
        </View>
      ))}
    </View>
  );
}

export default Button;
