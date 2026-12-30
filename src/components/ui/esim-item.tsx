import React, { useCallback, useMemo } from "react";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Theme } from "@/theme/colors";
import { useColors } from "@/hooks/use-colors";
import { cardBorderStyle } from "@/components/ui/card";
import CountryFlag, { type CoverageType } from "@/components/ui/country-flag";
import { unlimitedLabel } from "@/lib/format";
import DetailItem from "./detail-item";

/** The BFF sends -1 for an allowance with no limit: data, calls or SMS. */
export const UNLIMITED_ALLOWANCE = -1;

/** Value and unit to show for a plan allowance, with "Unlimited" in place of the -1 marker. Only data has a tier. */
export function allowanceDisplay(
  value: number | null | undefined,
  unit: string,
  isUnlimited = false,
  tier?: Esim["unlimitedTier"],
) {
  return isUnlimited || value === UNLIMITED_ALLOWANCE
    ? { value: unlimitedLabel(tier), suffix: "" }
    : { value, suffix: unit };
}

export interface Esim {
  catalogueId: string;
  actualSellingPrice: number;
  isUnlimited: boolean;
  // Absent on purchases made before the BFF had tiers.
  unlimitedTier?: "BASIC" | "PREMIUM" | null;
  // Optional: not present on display items built from ESimDocument/PlanHistoryEntry.
  serviceRegionCode?: string;
  serviceRegionFlag?: string | null;
  serviceRegionName?: string | null;
  coverageType: string;
  data?: number | null;
  sms?: number | null;
  validity: number | null;
  voice?: number | null;
  planType?: "DATA" | "DATA_CALLS_SMS";
  // Only present on catalogue plans - BACKUP plans are sorted after ACTIVE
  // ones (see DataPackTabGroup). Absent on installed eSIMs/purchase history.
  planStatus?: "ACTIVE" | "BACKUP";
  isTopupAvailable?: boolean;
  isAutoStart?: boolean;
  isKycRequired?: boolean;
  info?: string | null;
  countryWiseNetworkCoverages?: {
    countryCode?: string;
    countryName?: string;
    networks?: { name?: string; type?: string; types?: string[] }[];
  }[];
  // Only present on catalogue plans (Custom Regional). Used to pick the
  // two regions shown in its split flag image. Purchased eSIMs don't carry this.
  coverageCountries?: {
    countryCode?: string;
    countryName?: string;
  }[];
}

const styles = StyleSheet.create({
  esimItemContainer: {
    marginTop: Theme.spacing.lg,
  },
  horizontalPadding: {
    paddingHorizontal: 8,
  },
  // Grows to fill a taller slot, so cards side by side can share one height.
  esimItem: {
    flexGrow: 1,
    borderRadius: 21,
    padding: 16,
    gap: 8,
    width: "100%",
  },
  // Keeps the footer at the bottom when the card is stretched.
  footerSlot: {
    marginTop: "auto",
  },
  flagContainer: {
    position: "absolute",
    top: -12,
    right: 40,
    zIndex: 10,
  },
  // Rounded on every card; only cards with a Buy button get the bigger flag.
  flag: {
    borderRadius: 4,
  },
  buyCardFlag: {
    width: 85,
    height: 50,
  },
  titleContainer: {
    marginBottom: 5,
    paddingRight: 90,
  },
  country: {
    fontSize: 20,
    fontWeight: "700",
  },
  twoRows: {
    flexShrink: 1,
    gap: 4,
  },
  detailsRow: {
    flexDirection: "row",
    flexShrink: 1,
    gap: 12,
    alignItems: "center",
  },
  details: {
    fontSize: 14,
    fontWeight: "800",
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  buyButton: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: Theme.spacing.sm,
    borderRadius: Theme.borderRadius.large,
    borderWidth: 1.5,
    marginTop: Theme.spacing.sm,
  },
  buyButtonText: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingLeft: Theme.spacing.md,
  },
});

/** A plan's days, data, calls and SMS on one row, so every card is the same height. Checkout gives calls and SMS their own row. */
export const PlanAllowances = ({ plan, callsOnOwnRow = false }: { plan: Esim; callsOnOwnRow?: boolean }) => {
  const daysAndData = (
    <>
      <DetailItem fitOneLine iconName="calendar-outline" value={plan.validity} suffix="Days" />
      <DetailItem
        fitOneLine
        iconName="cellular-outline"
        {...allowanceDisplay(plan.data, "GB", plan.isUnlimited, plan.unlimitedTier)}
      />
    </>
  );
  const callsAndSms = (
    <>
      <DetailItem fitOneLine iconName="call-outline" {...allowanceDisplay(plan.voice, "Mins")} />
      <DetailItem fitOneLine iconName="chatbox-outline" {...allowanceDisplay(plan.sms, "SMS")} />
    </>
  );

  if (callsOnOwnRow && (plan.voice != null || plan.sms != null)) {
    return (
      <View style={styles.twoRows}>
        <View style={styles.detailsRow}>{daysAndData}</View>
        <View style={styles.detailsRow}>{callsAndSms}</View>
      </View>
    );
  }
  return (
    <View style={styles.detailsRow}>
      {daysAndData}
      {callsAndSms}
    </View>
  );
};

const ESIMItem = ({
  item,
  showBuyButton,
  containerStyle = {},
  onPress,
  footer,
  title,
  details,
}: {
  item: Esim;
  showBuyButton: boolean;
  containerStyle?: object;
  onPress?: () => void;
  // Optional extra content rendered below the plan details. Used by the home
  // page eSIM component to show install affordances / remaining data.
  footer?: React.ReactNode;
  // Replaces the plain region-name heading, e.g. an editable eSIM name.
  title?: React.ReactNode;
  // Replaces the plan details row, for a card that has no plan.
  details?: React.ReactNode;
}) => {
  const colors = useColors();

  const handleBuyCTAClick = useCallback(
    (id: string) => () => {
      router.navigate({
        pathname: `/checkout/[id]`,
        params: {
          id,
          item: JSON.stringify(item),
        },
      });
    },
    [item]
  );

  const content = useMemo(
    () => (
      <>
        <View style={styles.flagContainer}>
          <CountryFlag
            style={[styles.flag, showBuyButton && styles.buyCardFlag]}
            isoCode={item?.serviceRegionCode ?? ""}
            flagUrl={item?.serviceRegionFlag}
            size={40}
            coverageType={item?.coverageType as CoverageType}
            serviceRegionCode={item?.serviceRegionCode}
            serviceRegionName={item?.serviceRegionName}
            countryCodes={item?.coverageCountries?.flatMap((c) => (c.countryCode ? [c.countryCode] : []))}
          />
        </View>
        <View style={[styles.esimItem, cardBorderStyle(colors), { backgroundColor: colors.card }]}>
          <View style={styles.titleContainer}>
            {title ?? (
              <Text style={[styles.country, { color: colors.cardForeground }]}>
                {item.serviceRegionName}
              </Text>
            )}
          </View>
          {details ? <View style={styles.detailsRow}>{details}</View> : <PlanAllowances plan={item} />}
          {showBuyButton && (
            <TouchableOpacity
              style={[styles.buyButton, { backgroundColor: colors.shopCta, borderColor: colors.shopCtaBorder }]}
              onPress={handleBuyCTAClick(item.catalogueId)}
              accessibilityRole="button"
              accessibilityLabel={`View ${item.serviceRegionName || "plan"} for $${(item.actualSellingPrice || 0).toFixed(2)}`}
            >
              <DetailItem
                prefix="$"
                value={(item.actualSellingPrice || 0).toFixed(2)}
                color={colors.shopCtaForeground}
              />
              <View style={styles.buyButtonText}>
                <Ionicons name="cart-outline" size={20} color={colors.shopCtaForeground} />
                <Text style={[styles.details, { color: colors.shopCtaForeground }]}>View</Text>
              </View>
            </TouchableOpacity>
          )}
          {footer ? <View style={styles.footerSlot}>{footer}</View> : null}
        </View>
      </>
    ),
    [item, showBuyButton, handleBuyCTAClick, colors, footer, title, details]
  );

  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.esimItemContainer, containerStyle]}
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`${item?.serviceRegionName || "eSIM"} plan`}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.esimItemContainer, containerStyle]}>{content}</View>
  );
};

export default ESIMItem;
