import React, { useCallback, useMemo } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet, View, Text, Pressable, ScrollView, Platform, useWindowDimensions } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation, router } from "expo-router";
import _get from "lodash/get";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
  interpolate,
  Easing,
} from "react-native-reanimated";

import { useColors } from "@/hooks/use-colors";
import { useBffHealth } from "@/hooks/use-bff-health";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { Palette } from "@/theme/colors";
import { ESIM_EXTRA_DETAILS } from "@/lib/constants/checkout";
import CountryFlag, { type CoverageType } from "@/components/ui/country-flag";
import { HeaderBackControl, HEADER_BUTTON_SIZE } from "@/components/navigation/stack-header";
import { HeaderGlass, HEADER_GLASS_INSET } from "@/components/navigation/header";
import { cardBorderStyle } from "@/components/ui/card";
import { ServiceStatusBadge } from "@/components/service-status/service-status-badge";

import DetailItem from "@/components/ui/detail-item";
import type { Esim } from "@/components/ui/esim-item";
import { parseCheckoutPlan } from "../checkout-plan";

const PILL_ROW_HEIGHT = (Platform.OS === "ios" ? 16 : 40) - 44;
const HEADER_MIN_HEIGHT = 170 + PILL_ROW_HEIGHT;
// The expanded header never covers more than this share of the window.
const MAX_HEIGHT_RATIO = 0.6;
// Added below the safe area at the top.
const HEADER_PADDING_TOP = Platform.OS === "ios" ? 8 : 16;
const HEADER_PADDING_BOTTOM = 16;
// The title and plan details fill the collapsed header, so spare room sits between them, not at the bottom.
const SUMMARY_HEIGHT = HEADER_MIN_HEIGHT - HEADER_PADDING_TOP - HEADER_PADDING_BOTTOM;
// Space between the plan details and the expanded list below them, split around a divider.
const EXPANDED_GAP = 16;
const DIVIDER_HEIGHT = 1;

// With glass, its circle sits on the page edge as in native headers. Without it, the arrow's visible edge
// sits on the page edge: the iOS chevron is drawn about 11 pt inside its button, the Android arrow about 9 pt.
const BACK_MARGIN_LEFT = HEADER_GLASS_INSET ? 0 : Platform.OS === "ios" ? -10 : -8;
const TITLE_GAP = 12;
// Where the country name starts, so the plan details below can start there too.
const TITLE_INDENT = BACK_MARGIN_LEFT + HEADER_BUTTON_SIZE + 2 * HEADER_GLASS_INSET + TITLE_GAP;

const createStyles = (colors: Palette) => StyleSheet.create({
  header: {
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingHorizontal: 16,
    paddingBottom: HEADER_PADDING_BOTTOM,
    overflow: "hidden",
  },
  summary: {
    height: SUMMARY_HEIGHT,
    justifyContent: "space-between",
  },
  // Marks the plan details and the list as separate groups, since they start at different left edges.
  divider: {
    height: DIVIDER_HEIGHT,
    marginVertical: EXPANDED_GAP / 2,
    backgroundColor: colors.border,
  },
  countryFlagContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  // The negative vertical margin keeps the glass from making the row taller.
  backButton: {
    marginLeft: BACK_MARGIN_LEFT,
    marginRight: TITLE_GAP,
    marginVertical: -HEADER_GLASS_INSET,
  },
  mainContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
    marginRight: 8,
  },
  countryText: {
    fontSize: 30,
    fontWeight: "700",
    flex: 1,
    flexShrink: 1,
  },
  flag: {
    borderRadius: 6,
  },
  detailsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
    marginLeft: TITLE_INDENT,
  },
  detailItemsContainer: {
    flexDirection: "row",
    gap: 12,
    flexShrink: 1,
  },
  expandedItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  extraContentLabel: {
    marginRight: 8,
  },
  pillHandle: {
    backgroundColor: colors.handle,
    borderRadius: 10,
    width: 32,
    height: 20,
    marginLeft: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  networkLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  networkLinkText: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.cardForeground,
  },
});

const ExpandableContent = ({
  eSimItem,
  onNetworkPress,
  onContentSizeChange,
}: {
  eSimItem: Esim | null;
  onNetworkPress: () => void;
  onContentSizeChange?: (w: number, h: number) => void;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const isMultiCountry = eSimItem?.coverageType !== "LOCAL";

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      scrollEnabled={true}
      contentContainerStyle={{ gap: 12 }}
      onContentSizeChange={onContentSizeChange}
    >
      {ESIM_EXTRA_DETAILS.map((item, index) => {
        const value = _get(eSimItem, item.key);

        if (item.hideWhenNullish && (value == null || (typeof value === "string" && value.trim() === ""))) {
          return null;
        }

        const isNetworkRow = item.key === "countryWiseNetworkCoverages";

        if (isNetworkRow && isMultiCountry) {
          const coverage: unknown[] = Array.isArray(value) ? value : [];
          return (
            <View key={index} style={styles.expandedItem}>
              <DetailItem
                iconName={item.iconName}
                value={item.label}
                highlight={false}
                containerStyles={styles.extraContentLabel}
              />
              <Pressable
                onPress={onNetworkPress}
                style={styles.networkLink}
                hitSlop={8}
              >
                <Text style={styles.networkLinkText}>
                  {coverage.length} {coverage.length === 1 ? "country" : "countries"}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={colors.cardForeground}
                />
              </Pressable>
            </View>
          );
        }

        return (
          <View key={index} style={[!item.isFlexColumn && styles.expandedItem]}>
            <DetailItem
              iconName={item.iconName}
              value={item.label}
              highlight={false}
              containerStyles={styles.extraContentLabel}
            />
            <DetailItem
              value={item.formatter?.(value)}
              highlight={false}
              containerStyles={item.dataContainerStyles}
            />
          </View>
        );
      })}
    </ScrollView>
  );
};

const CheckoutHeader = ({ eSimDetails }: { eSimDetails?: unknown }) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isHealthy } = useBffHealth();
  const maxAllowedHeight = useWindowDimensions().height * MAX_HEIGHT_RATIO;

  const computedHeaderHeight = useMemo(() => {
    return HEADER_MIN_HEIGHT + insets.top;
  }, [insets.top]);

  const eSimItem = parseCheckoutPlan(eSimDetails);

  // useSharedValues keeps worklets and styles in sync without React re-renders
  const contentHeight = useSharedValue(0);
  const animatedHeight = useSharedValue(computedHeaderHeight);
  const isExpanded = useSharedValue(false);

  // Derived value instantly updates the max height when contentHeight finishes measuring
  const headerMaxHeight = useDerivedValue(() => {
    return Math.min(
      contentHeight.value + computedHeaderHeight + EXPANDED_GAP + DIVIDER_HEIGHT,
      maxAllowedHeight
    );
  });

  const networkCoverage = useMemo(
    () => eSimItem?.countryWiseNetworkCoverages ?? [],
    [eSimItem]
  );

  const handleNetworkPress = () => {
    router.push({
      pathname: "/(tabs)/(shop)/coverage",
      params: { data: JSON.stringify(networkCoverage) },
    });
  };

  const navigation = useNavigation();

  const toggleExpanded = () => {
    "worklet";
    if (isExpanded.value) {
      isExpanded.value = false;
      animatedHeight.value = withTiming(computedHeaderHeight, {
        duration: 250,
        easing: Easing.out(Easing.ease),
      });
    } else {
      isExpanded.value = true;
      animatedHeight.value = withTiming(headerMaxHeight.value, {
        duration: 250,
        easing: Easing.out(Easing.ease),
      });
    }
  };
  
  const panGesture = Gesture.Pan().onEnd((event) => {
    "worklet";
    const dy = event.translationY;
    if (Math.abs(dy) > 20) {
      const shouldExpand  = dy > 0 && !isExpanded.value;
      const shouldCollapse = dy < 0 &&  isExpanded.value;
      if (shouldExpand || shouldCollapse) {
        toggleExpanded();
      }
    }
  });

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const countryAndFlagWithGoBack = (
    <View style={styles.countryFlagContainer}>
      <View style={styles.mainContent}>
        <View style={styles.backButton}>
          <HeaderGlass>
            <HeaderBackControl onPress={handleBack} tintColor={colors.background} />
          </HeaderGlass>
        </View>
        <Text
          style={[styles.countryText, { color: colors.cardForeground }]}
          numberOfLines={2}
          adjustsFontSizeToFit
        >
          {_get(eSimItem, "serviceRegionName")}
        </Text>
      </View>
      <CountryFlag
        style={styles.flag}
        isoCode={eSimItem?.serviceRegionCode}
        flagUrl={eSimItem?.serviceRegionFlag}
        size={60}
        coverageType={eSimItem?.coverageType as CoverageType | undefined}
        serviceRegionCode={eSimItem?.serviceRegionCode}
        serviceRegionName={eSimItem?.serviceRegionName}
        countryCodes={eSimItem?.coverageCountries?.flatMap((c: { countryCode?: string }) =>
          c.countryCode ? [c.countryCode] : []
        )}
      />
      {!isHealthy && <HeaderGlass><ServiceStatusBadge /></HeaderGlass>}
    </View>
  );

  const detailItems = (
    <View style={styles.detailItemsContainer}>
      <DetailItem
        iconName="calendar-outline"
        value={_get(eSimItem, "validity")}
        suffix="Days"
      />
      <DetailItem
        iconName="cellular-outline"
        value={eSimItem?.isUnlimited ? "Unlimited" : _get(eSimItem, "data")}
        suffix={eSimItem?.isUnlimited ? "" : "GB"}
      />
      <DetailItem
        iconName="call-outline"
        value={_get(eSimItem, "voice")}
        suffix="Mins"
      />
      <DetailItem
        iconName="chatbox-outline"
        value={_get(eSimItem, "sms")}
        suffix="SMS"
      />
    </View>
  );

  const animatedHeaderStyle = useAnimatedStyle(() => ({
    height: animatedHeight.value,
  }));

  const animatedContentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      animatedHeight.value,
      [computedHeaderHeight, headerMaxHeight.value],
      [0, 1]
    ),
  }));

  const animatedArrowDownStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      animatedHeight.value,
      [computedHeaderHeight, headerMaxHeight.value],
      [1, 0]
    ),
  }));

  const animatedArrowUpStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      animatedHeight.value,
      [computedHeaderHeight, headerMaxHeight.value],
      [0, 1]
    ),
  }));

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        style={[
          styles.header,
          // iOS includes the notch/dynamic island height in insets.top
          cardBorderStyle(colors),
          { paddingTop: insets.top + HEADER_PADDING_TOP, backgroundColor: colors.card },
          animatedHeaderStyle,
        ]}
      >
        {/* A plain Pressable, not a gesture-handler tap, so buttons inside (back, service badge, network) keep their taps to themselves. */}
        <Pressable onPress={toggleExpanded} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel="Show or hide plan details">
        <View style={styles.summary}>
          {countryAndFlagWithGoBack}
          <View style={styles.detailsRow}>
            {detailItems}
            <View style={styles.pillHandle}>
              <Animated.View style={animatedArrowDownStyle}>
                <Ionicons name="chevron-down" size={12} color={colors.handleArrow} />
              </Animated.View>
              <Animated.View
                style={[StyleSheet.absoluteFill, styles.arrowCenter, animatedArrowUpStyle]}
              >
                <Ionicons name="chevron-up" size={12} color={colors.handleArrow} />
              </Animated.View>
            </View>
          </View>
        </View>

        <Animated.View style={animatedContentStyle}>
          <View style={styles.divider} />
          <ExpandableContent
            eSimItem={eSimItem}
            onNetworkPress={handleNetworkPress}
            onContentSizeChange={(_width, height) => {
              contentHeight.value = height;
            }}
          />
        </Animated.View>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
};

export default CheckoutHeader;
