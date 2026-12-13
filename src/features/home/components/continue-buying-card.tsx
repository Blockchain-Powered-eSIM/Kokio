import React from "react";
import { View } from "react-native";

import ESIMItem, { type Esim } from "@/components/ui/esim-item";
import DetailItem from "@/components/ui/detail-item";
import { Button } from "@/components/ui/button";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { LastBrowsed } from "@/features/shop/last-browsed";
import { createHomeStyles } from "../home-styles";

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
  const shown = displayItem(item);

  const footer = (
    <View style={homeStyles.cardFooter}>
      <Button
        size="medium"
        onCard
        icon="cart-outline"
        onPress={onContinue}
        loading={isLoading}
        accessibilityLabel={`Continue buying ${shown.serviceRegionName ?? "this plan"}`}
      >
        Continue
      </Button>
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
