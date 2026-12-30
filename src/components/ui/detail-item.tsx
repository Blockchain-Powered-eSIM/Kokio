import React from "react";
import _isNil from "lodash/isNil";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useColors } from "@/hooks/use-colors";

const styles = StyleSheet.create({
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  details: {
    fontSize: 14,
  },
  text: {},
  shrink: {
    flexShrink: 1,
  },
});

type DetailItemProps = {
  iconName?: React.ComponentProps<typeof Ionicons>["name"];
  prefix?: React.ReactNode;
  value?: React.ReactNode;
  suffix?: React.ReactNode;
  highlight?: boolean;
  containerStyles?: StyleProp<ViewStyle>;
  /** Text and icon colour; defaults to the card's text colour. */
  color?: string;
  /** Shrinks the text on a screen too narrow for the row, instead of wrapping or running past the edge. */
  fitOneLine?: boolean;
};

const FIT_ONE_LINE = {
  numberOfLines: 1,
  adjustsFontSizeToFit: true,
  minimumFontScale: 0.7,
} as const;

const DetailItem = ({
  iconName,
  prefix,
  value,
  suffix,
  highlight = true,
  containerStyles,
  color,
  fitOneLine = false,
}: DetailItemProps) => {
  const colors = useColors();
  const textColor = color ?? colors.cardForeground;
  const fitProps = fitOneLine ? FIT_ONE_LINE : undefined;
  const fitStyle = fitOneLine && styles.shrink;

  if (_isNil(value)) {
    return null;
  }

  return (
    <View style={[styles.detailItem, fitStyle, containerStyles]}>
      {iconName && <Ionicons name={iconName} size={20} color={textColor} />}
      {prefix && <Text style={[styles.text, { color: textColor }]}>{prefix}</Text>}
      <Text {...fitProps} style={[styles.details, fitStyle, { color: textColor }, highlight && { fontWeight: "800" }]}>
        {value ?? ""}
      </Text>
      {suffix && <Text {...fitProps} style={[styles.text, fitStyle, { color: textColor }]}>{suffix}</Text>}
    </View>
  );
};

export default DetailItem;
