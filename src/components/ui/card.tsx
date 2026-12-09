import {
  Text as DefaultText,
  View as DefaultView,
  StyleSheet,
  type ViewStyle,
} from "react-native";

import type { ThemedTextProps } from "@/components/themed-text";
import type { ThemedViewProps } from "@/components/themed-view";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { Palette } from "@/theme/colors";

const staticStyles = StyleSheet.create({
  cardHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 0,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 700,
  },
  cardContent: {
    padding: 16,
  },
  cardFooter: {
    paddingLeft: 16,
    paddingRight: 16,
    paddingBottom: 16,
    paddingTop: 0,
  },
});

/**
 * Hairline edge for anything painted with `colors.card`. Shows only in dark mode, where a card is
 * one grey step above the black page; in light mode the colour is transparent.
 */
export const cardBorderStyle = (colors: Palette): ViewStyle => ({
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: colors.cardBorder,
});

const createCardStyle = (colors: Palette) => StyleSheet.create({
  card: {
    width: "100%",
    backgroundColor: colors.card,
    borderRadius: 21,
  },
});

function Card(props: ThemedViewProps) {
  const { style, lightColor, darkColor, children, ...otherProps } = props;
  const cardStyle = useThemedStyles(createCardStyle);
  const { isDark } = useTheme();
  const colors = useColors();
  const backgroundColor = (isDark ? darkColor : lightColor) ?? colors.card;
  return (
    <DefaultView
      style={[cardStyle.card, cardBorderStyle(colors), { backgroundColor }, style]}
      {...otherProps}
    >
      {children}
    </DefaultView>
  );
}

function CardHeader(props: ThemedViewProps) {
  const { style, lightColor: _lightColor, darkColor: _darkColor, children, ...otherProps } = props;
  return (
    <DefaultView style={[staticStyles.cardHeader, style]} {...otherProps}>
      {children}
    </DefaultView>
  );
}

function CardTitle(props: ThemedTextProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const { isDark } = useTheme();
  const colors = useColors();
  const color = (isDark ? darkColor : lightColor) ?? colors.cardForeground;

  return (
    <DefaultText style={[{ color }, staticStyles.cardTitle, style]} {...otherProps} />
  );
}

function CardContent(props: ThemedViewProps) {
  const { style, lightColor: _lightColor, darkColor: _darkColor, children, ...otherProps } = props;
  return (
    <DefaultView style={[staticStyles.cardContent, style]} {...otherProps}>
      {children}
    </DefaultView>
  );
}

function CardFooter(props: ThemedViewProps) {
  const { style, lightColor: _lightColor, darkColor: _darkColor, children, ...otherProps } = props;
  return (
    <DefaultView style={[staticStyles.cardFooter, style]} {...otherProps}>
      {children}
    </DefaultView>
  );
}

export { Card, CardHeader, CardTitle, CardContent, CardFooter };
