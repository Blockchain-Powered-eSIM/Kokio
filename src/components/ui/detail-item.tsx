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
};

const DetailItem = ({
  iconName,
  prefix,
  value,
  suffix,
  highlight = true,
  containerStyles,
  color,
}: DetailItemProps) => {
  const colors = useColors();
  const textColor = color ?? colors.cardForeground;

  if (_isNil(value)) {
    return null;
  }

  return (
    <View style={[styles.detailItem, containerStyles]}>
      {iconName && <Ionicons name={iconName} size={20} color={textColor} />}
      {prefix && <Text style={[styles.text, { color: textColor }]}>{prefix}</Text>}
      <Text style={[styles.details, { color: textColor }, highlight && { fontWeight: "800" }]}>
        {value ?? ""}
      </Text>
      {suffix && <Text style={[styles.text, { color: textColor }]}>{suffix}</Text>}
    </View>
  );
};

export default DetailItem;
