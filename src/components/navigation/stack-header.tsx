import { router } from "expo-router";
import { HeaderBackButton } from "expo-router/react-navigation";
import type { NativeStackNavigationOptions } from "expo-router/native-stack";
import { Pressable, type ColorValue } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { useColors } from "@/hooks/use-colors";
import { ServiceStatusBadge } from "@/components/service-status/service-status-badge";
import { useBffHealth } from "@/hooks/use-bff-health";

type HeaderLeftProps = Parameters<NonNullable<NativeStackNavigationOptions["headerLeft"]>>[0];

interface HeaderBackControlProps {
  onPress?: () => void;
  tintColor?: ColorValue;
}

// Single back control for the app: chevron only, no label, themed by the navigation header tint.
export function HeaderBackControl({ onPress, tintColor }: HeaderBackControlProps) {
  const headerText = useColors().headerText;
  return (
    <HeaderBackButton
      displayMode="minimal"
      tintColor={(tintColor ?? headerText) as string}
      onPress={onPress ?? (() => router.back())}
      accessibilityLabel="Go back"
    />
  );
}

interface HeaderIconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
}

// Square, so the glass that iOS puts around header items comes out round.
export function HeaderIconButton({ icon, onPress, accessibilityLabel, disabled }: HeaderIconButtonProps) {
  const headerText = useColors().headerText;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Ionicons name={icon} size={26} color={headerText} />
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
    headerTitleStyle: { fontFamily: "Lexend", fontSize: 18, color: headerText },
  };
}
