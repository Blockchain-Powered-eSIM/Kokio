import type { ReactNode } from "react";
import { Platform, View, ViewStyle, TextStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";

import { ThemedText } from "@/components/themed-text";
import { ServiceStatusBadge } from "@/components/service-status/service-status-badge";
import { HEADER_BUTTON_SIZE } from "@/components/navigation/stack-header";

import { useBffHealth } from "@/hooks/use-bff-health";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";
import { Theme } from "@/theme/colors";

const HEADER_HEIGHT = 40;
const USE_GLASS = Platform.OS === "ios" && isLiquidGlassAvailable();
// Native headers draw a 44pt glass circle around their 36pt buttons.
const GLASS_SIZE = 44;

/** Space the glass adds on each side of a header button. 0 where no glass is drawn. */
export const HEADER_GLASS_INSET = USE_GLASS ? (GLASS_SIZE - HEADER_BUTTON_SIZE) / 2 : 0;

/**
 * The 44pt Liquid Glass circle (or capsule) iOS draws around native header buttons, for buttons drawn in JS.
 * Render it only when something shows inside, or an empty glass circle appears. No glass on Android.
 */
export function HeaderGlass({ children }: { children: ReactNode }) {
  const { isDark } = useTheme();
  if (!USE_GLASS) return <>{children}</>;
  return (
    <GlassView
      // Follow the app's own theme, as the native bar does, not the phone's setting.
      colorScheme={isDark ? "dark" : "light"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        height: GLASS_SIZE,
        minWidth: GLASS_SIZE,
        paddingHorizontal: (GLASS_SIZE - HEADER_BUTTON_SIZE) / 2,
        borderRadius: GLASS_SIZE / 2,
      }}
    >
      {children}
    </GlassView>
  );
}

interface HeaderProps {
  title: string;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  containerStyle?: ViewStyle;
  rightElement?: ReactNode;
  leftElement?: ReactNode;
}

const Header = ({
  title,
  style = {},
  titleStyle = {},
  containerStyle = {},
  rightElement,
  leftElement,
}: HeaderProps) => {
  const colors = useColors();
  const { isHealthy } = useBffHealth();
  const headerTextColor = colors.headerText;
  const backgroundColor = colors.background;

  const SIDE_WIDTH = 40;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        // Fixed, so a header button (36 pt) never makes one header taller than another and pushes its title down.
        height: HEADER_HEIGHT,
        paddingHorizontal: Theme.spacing.md,
        backgroundColor,
        ...containerStyle,
      }}
    >
      {/* left slot keeps the title centred when empty */}
      <View style={leftElement ? { minWidth: SIDE_WIDTH, alignItems: "flex-start" } : { width: SIDE_WIDTH }}>
        {leftElement && <HeaderGlass>{leftElement}</HeaderGlass>}
      </View>

      <View style={{ flex: 1, alignItems: "center", ...style }}>
        <ThemedText
          style={{ color: headerTextColor, ...titleStyle }}
          className="text-[18px] font-Lexend"
        >
          {title || ""}
        </ThemedText>
      </View>

      {/* Custom element plus the service badge. The min width keeps the title centred. */}
      <View style={{ minWidth: SIDE_WIDTH, flexDirection: "row", alignItems: "center", justifyContent: "flex-end" }}>
        {(rightElement || !isHealthy) && (
          <HeaderGlass>
            {rightElement}
            <ServiceStatusBadge />
          </HeaderGlass>
        )}
      </View>
    </View>
  );
};

/** Header for screens drawn edge to edge: also fills the notch area with the header background. */
export function TopHeader(props: HeaderProps) {
  const backgroundColor = useColors().background;
  return (
    <SafeAreaView edges={["top"]} style={{ backgroundColor }}>
      <Header {...props} />
    </SafeAreaView>
  );
}

export default Header;
