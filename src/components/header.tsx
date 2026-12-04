import type { ReactNode } from "react";
import { View, ViewStyle, TextStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ServiceStatusBadge } from "@/components/service-status/service-status-badge";

import { useColors } from "@/hooks/use-colors";
import { Theme } from "@/theme/colors";

const HEADER_HEIGHT = 40;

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
        {leftElement}
      </View>

      {/* centre — title */}
      <View style={{ flex: 1, alignItems: "center", ...style }}>
        <ThemedText
          style={{ color: headerTextColor, ...titleStyle }}
          className="text-[18px] font-Lexend"
        >
          {title || ""}
        </ThemedText>
      </View>

      {/* right — custom element plus the service badge; min width keeps the title centred */}
      <View style={{ minWidth: SIDE_WIDTH, flexDirection: "row", alignItems: "center", justifyContent: "flex-end" }}>
        {rightElement}
        <ServiceStatusBadge />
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
