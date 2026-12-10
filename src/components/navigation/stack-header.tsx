import { router } from "expo-router";
import type { NativeStackNavigationOptions } from "expo-router/native-stack";
import { Platform, Pressable, type ColorValue } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { useColors } from "@/hooks/use-colors";
import { ServiceStatusBadge } from "@/components/service-status/service-status-badge";
import { useBffHealth } from "@/hooks/use-bff-health";

type HeaderLeftProps = Parameters<NonNullable<NativeStackNavigationOptions["headerLeft"]>>[0];

interface HeaderBackControlProps {
  onPress?: () => void;
  tintColor?: ColorValue;
}

/** Side of every header button. Square, so the glass iOS draws around header items comes out round. */
export const HEADER_BUTTON_SIZE = 36;

// Single back control for the app: the platform's back arrow, centred in a header button.
// The library's back button pads the arrow on one side, which made the iOS glass oval with the arrow off-centre.
export function HeaderBackControl({ onPress, tintColor }: HeaderBackControlProps) {
  const isIos = Platform.OS === "ios";
  return (
    <HeaderIconButton
      icon={isIos ? "chevron-back" : "arrow-back"}
      onPress={onPress ?? (() => router.back())}
      accessibilityLabel="Go back"
      tintColor={tintColor}
      // The chevron's point sits on its left, so centring its box makes it look right of centre.
      iconOffsetX={isIos ? -HEADER_BUTTON_SIZE * 0.05 : 0}
    />
  );
}

interface HeaderIconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
  tintColor?: ColorValue;
  /** Moves the icon sideways for glyphs whose visible shape is not centred in their box. */
  iconOffsetX?: number;
}

export function HeaderIconButton({ icon, onPress, accessibilityLabel, disabled, tintColor, iconOffsetX = 0 }: HeaderIconButtonProps) {
  const headerText = useColors().headerText;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      style={{ width: HEADER_BUTTON_SIZE, height: HEADER_BUTTON_SIZE, alignItems: "center", justifyContent: "center" }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Ionicons
        name={icon}
        size={26}
        color={(tintColor ?? headerText) as string}
        style={{ transform: [{ translateX: iconOffsetX }] }}
      />
    </Pressable>
  );
}

// A headerLeft function replaces the default back button, so the chevron must be rendered here whenever there is a previous screen.
export const stackScreenOptions: NativeStackNavigationOptions = {
  headerBackTitle: "",
  headerLeft: ({ canGoBack, tintColor }: HeaderLeftProps) =>
    canGoBack ? <HeaderBackControl tintColor={tintColor} /> : null,
};

// Native headers match the custom Header component: same background, text colour and Lexend title.
// The service badge is added only while there is an issue: iOS wraps any headerRight, even an empty one,
// in a glass circle. A screen that sets its own headerRight must render ServiceStatusBadge itself.
export function useStackHeaderOptions(): NativeStackNavigationOptions {
  const colors = useColors();
  const { isHealthy } = useBffHealth();
  const background = colors.background;
  const headerText = colors.headerText;
  return {
    ...stackScreenOptions,
    headerRight: isHealthy ? undefined : () => <ServiceStatusBadge />,
    headerTitleAlign: "center",
    headerStyle: { backgroundColor: background },
    headerTintColor: headerText,
    // Regular weight like the custom Header; iOS otherwise draws native titles semibold.
    headerTitleStyle: { fontFamily: "Lexend", fontSize: 18, fontWeight: "400", color: headerText },
  };
}
