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
};

const DetailItem = ({
  iconName,
  prefix,
  value,
  suffix,
  highlight = true,
  containerStyles,
}: DetailItemProps) => {
  const colors = useColors();

  if (_isNil(value)) {
    return null;
  }

  return (
    <View style={[styles.detailItem, containerStyles]}>
      {iconName && <Ionicons name={iconName} size={20} color={colors.cardForeground} />}
      {prefix && <Text style={[styles.text, { color: colors.cardForeground }]}>{prefix}</Text>}
      <Text style={[styles.details, { color: colors.cardForeground }, highlight && { fontWeight: "800" }]}>
        {value ?? ""}
      </Text>
      {suffix && <Text style={[styles.text, { color: colors.cardForeground }]}>{suffix}</Text>}
    </View>
  );
};

export default DetailItem;
