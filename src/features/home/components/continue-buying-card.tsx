import React from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import ESIMItem, { type Esim } from "@/components/ui/esim-item";
import DetailItem from "@/components/ui/detail-item";
import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useTheme } from "@/providers/theme-context";
import type { LastBrowsed } from "@/features/shop/last-browsed";
import { cardButtonColor, createHomeStyles } from "../home-styles";

function displayItem(item: LastBrowsed): Esim {
  if (item.kind === "plan") return item.plan;
  return {
    catalogueId: item.code,
    actualSellingPrice: 0,
    isUnlimited: false,
    validity: null,
    coverageType: item.coverageType,
    serviceRegionCode: item.code,
    serviceRegionName: item.name,
  };
}

/** The last plan or plan list looked at without buying, as an eSIM card on Home. */
export default function ContinueBuyingCard({
  item,
  onContinue,
  isLoading,
}: {
  item: LastBrowsed;
  onContinue: () => void;
  isLoading: boolean;
}) {
  const homeStyles = useThemedStyles(createHomeStyles);
  const colors = useColors();
  const { isDark } = useTheme();
  const shown = displayItem(item);

  const footer = (
    <View style={homeStyles.cardFooter}>
      <TouchableOpacity
        style={[homeStyles.cardButton, { backgroundColor: cardButtonColor(colors, isDark) }]}
        onPress={onContinue}
        disabled={isLoading}
        accessibilityRole="button"
        accessibilityLabel={`Continue buying ${shown.serviceRegionName ?? "this plan"}`}
        accessibilityState={{ busy: isLoading }}
      >
        {isLoading ? (
          <ActivityIndicator size={15} color={colors.primaryForeground} />
        ) : (
          <Ionicons name="cart-outline" size={15} color={colors.primaryForeground} />
        )}
        <Text style={homeStyles.cardButtonText}>Continue</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ESIMItem
      item={shown}
      showBuyButton={false}
      containerStyle={homeStyles.cardFill}
      // A plan list has no single plan's details, so it shows its cheapest price and plan count instead.
      details={
        item.kind === "plans" ? (
          <>
            <DetailItem iconName="pricetag-outline" prefix="From $" value={item.fromPrice.toFixed(2)} />
            <DetailItem iconName="layers-outline" value={item.planCount} suffix={item.planCount === 1 ? "plan" : "plans"} />
          </>
        ) : undefined
      }
      footer={footer}
    />
  );
}
