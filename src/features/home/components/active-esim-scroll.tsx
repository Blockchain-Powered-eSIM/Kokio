import React from "react";
import { ActivityIndicator, View, Text, FlatList, StyleSheet, Platform, TouchableOpacity, Linking, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import _isEmpty from "lodash/isEmpty";

import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { Palette } from "@/theme/colors";
import { useEsims } from "@/features/esim/hooks/use-esims";
import { useBuyAgain } from "@/features/esim/hooks/use-buy-again";
import { useAllEsimUsage } from "@/features/esim/hooks/use-esim-usage";
import ESIMItem from "@/components/ui/esim-item";
import EsimLabelEditor from "@/features/esim/components/esim-label-editor";
import type { ESimDocument, ESimUsage } from "@/lib/api/bff/esim";
import { esimDocToDisplayItem, lastPurchaseTime, remainingData, selectHomeEsims } from "@/features/esim/esim-display";
import { appleInstallUrl, buildLpa, openInstallation } from "@/features/esim/esim-install";
import { UsageBar } from "@/features/esim/components/usage-bar";
import { logger } from "@/lib/logger";
import { confirmUser } from "@/lib/auth/confirm-user";
import { useLastBrowsed, type LastBrowsed } from "@/features/shop/last-browsed";
import { openPlansFromOutsideShop } from "@/features/shop/shop-navigation";
import { HOME_CARD_SPACING, cardButtonColor, createHomeStyles } from "../home-styles";
import ContinueBuyingCard from "./continue-buying-card";

// ─── Constants ────────────────────────────────────────────────────────────────

// Cards in the row take 90% of the window, so the next one peeks in.
const ITEM_WIDTH_RATIO = 0.9;
// Loading key and list key of the Continue buying card. eSIM cards use their eSimRef.
const CONTINUE_BUYING_KEY = "continue-buying";

type HomeCard = { kind: "esim"; doc: ESimDocument } | { kind: "continue"; item: LastBrowsed };

// ─── Styles ───────────────────────────────────────────────────────────────────

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    listContainer: {
      paddingHorizontal: HOME_CARD_SPACING,
    },
    emptyCard: {
      marginHorizontal: HOME_CARD_SPACING,
      marginTop: 8,
      backgroundColor: colors.card,
      borderRadius: 18,
      paddingVertical: 12,
      paddingHorizontal: 16,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.cardForeground,
    },
    emptySubtitle: {
      fontSize: 14,
      color: colors.cardForeground,
      textAlign: "center",
    },
    remainingRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    remainingLabel: {
      fontSize: 13,
    },
    remainingValue: {
      fontSize: 13,
      fontWeight: "600",
    },
    usageBar: {
      marginTop: 6,
    },
  });

// ─── HomeEsimCard ─────────────────────────────────────────────────────────────

// Extends ESIMItem, for the home page only, with install affordances (iOS
// "Quick install" button / Android LPA string) when not yet installed, or
// remaining data when installed. Mirrors the Orders page dropdown (4a.1).
const HomeEsimCard = ({
  doc,
  onPress,
  usage,
  usageLoading,
  usageIsError,
  onBuyAgain,
  isBuyAgainLoading,
}: {
  doc: ESimDocument;
  onPress: () => void;
  onBuyAgain: () => void;
  isBuyAgainLoading: boolean;
  usage: ESimUsage | undefined;
  usageLoading: boolean;
  usageIsError: boolean;
}) => {
  const styles = useThemedStyles(createStyles);
  const homeStyles = useThemedStyles(createHomeStyles);
  const colors = useColors();
  const { isDark } = useTheme();
  const buttonStyle = [homeStyles.cardButton, { backgroundColor: cardButtonColor(colors, isDark) }];

  const isInstalled = doc.activationStatus === "INSTALLED";
  const lpa = buildLpa(doc);
  const remaining = remainingData(doc, { usage, isLoading: usageLoading, isError: usageIsError });

  const handleQuickInstall = async () => {
    if (!lpa || !(await confirmUser())) return;
    try {
      await Linking.openURL(appleInstallUrl(lpa));
    } catch (err) {
      logger.error("ESIM_QUICK_INSTALL_FAILED", { err });
    }
  };

  // A plan can end before its eSIM was ever installed, and installing it then is no use.
  const footer = isInstalled || remaining.hasEnded ? (
    <View style={homeStyles.cardFooter}>
      <View style={styles.remainingRow}>
        <Text
          style={[
            styles.remainingLabel,
            { color: isDark ? "rgba(0, 0, 0, 0.6)" : colors.mutedForeground },
          ]}
        >
          {remaining.isLive ? "Data Remaining" : remaining.text}
        </Text>
        {remaining.isLive ? (
          <Text style={[styles.remainingValue, { color: colors.cardForeground }]}>
            {remaining.text}
          </Text>
        ) : remaining.hasEnded ? (
          <TouchableOpacity
            style={buttonStyle}
            onPress={onBuyAgain}
            disabled={isBuyAgainLoading}
            accessibilityRole="button"
            accessibilityLabel="Buy this plan again"
            accessibilityState={{ busy: isBuyAgainLoading }}
          >
            {isBuyAgainLoading ? (
              <ActivityIndicator size={15} color={colors.primaryForeground} />
            ) : (
              <Ionicons name="cart-outline" size={15} color={colors.primaryForeground} />
            )}
            <Text style={homeStyles.cardButtonText}>Buy again</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {remaining.isLive ? <UsageBar usage={usage} style={styles.usageBar} /> : null}
    </View>
  ) : !lpa ? null : Platform.OS === "ios" ? (
    <TouchableOpacity
      style={[homeStyles.cardFooter, buttonStyle]}
      onPress={handleQuickInstall}
      accessibilityRole="button"
      accessibilityLabel="Quick install this eSIM"
    >
      <Ionicons name="download-outline" size={15} color={colors.primaryForeground} />
      <Text style={homeStyles.cardButtonText}>Quick install</Text>
    </TouchableOpacity>
  ) : (
    <TouchableOpacity
      style={[homeStyles.cardFooter, buttonStyle]}
      onPress={() => openInstallation(lpa)}
      accessibilityRole="button"
      accessibilityLabel="Install this eSIM"
    >
      <Ionicons name="download-outline" size={15} color={colors.primaryForeground} />
      <Text style={homeStyles.cardButtonText}>Install eSIM</Text>
    </TouchableOpacity>
  );

  return (
    <ESIMItem
      item={esimDocToDisplayItem(doc)}
      showBuyButton={false}
      onPress={onPress}
      containerStyle={homeStyles.cardFill}
      footer={footer}
      title={<EsimLabelEditor doc={doc} color={colors.cardForeground} />}
    />
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

// No props — self-fetching via useEsims().
const ActiveESIMsScroll = () => {
  const styles = useThemedStyles(createStyles);
  const homeStyles = useThemedStyles(createHomeStyles);
  const colors = useColors();
  const itemWidth = useWindowDimensions().width * ITEM_WIDTH_RATIO;

  const { esims, isLoading } = useEsims();
  const { buyAgain, loadingKey } = useBuyAgain();
  const lastBrowsed = useLastBrowsed(lastPurchaseTime(esims));

  const hasInstalled = esims.some((e) => e.activationStatus === "INSTALLED");

  // One call for every card's usage instead of one GET per card.
  const { usageByEsimRef, isLoading: usageLoading, isError: usageIsError } =
    useAllEsimUsage(hasInstalled);

  const homeEsims = selectHomeEsims(esims, (doc) =>
    remainingData(doc, { usage: usageByEsimRef[doc.eSimRef], isLoading: usageLoading, isError: usageIsError }),
  );

  // Navigate to the Orders tab, expanding the card for this eSIM.
  // Uses eSimRef as the expand key — orders.tsx matches on eSimRef.
  const handleESIMPress = (doc: ESimDocument) => {
    return () => {
      router.push({
        pathname: "/(tabs)/orders",
        params: { expandOrderId: doc.eSimRef },
      });
    };
  };

  // The last plan browsed without buying comes first, as one more card.
  const cards: HomeCard[] = [
    ...(lastBrowsed ? [{ kind: "continue" as const, item: lastBrowsed }] : []),
    ...homeEsims.map((doc): HomeCard => ({ kind: "esim", doc })),
  ];

  const renderCard = (card: HomeCard) =>
    card.kind === "esim" ? (
      <HomeEsimCard
        doc={card.doc}
        onPress={handleESIMPress(card.doc)}
        onBuyAgain={() => buyAgain(card.doc.planHistory.at(-1), card.doc.eSimRef)}
        isBuyAgainLoading={loadingKey === card.doc.eSimRef}
        usage={usageByEsimRef[card.doc.eSimRef]}
        usageLoading={usageLoading}
        usageIsError={usageIsError}
      />
    ) : (
      <ContinueBuyingCard
        item={card.item}
        isLoading={loadingKey === CONTINUE_BUYING_KEY}
        onContinue={() =>
          card.item.kind === "plan"
            ? buyAgain(card.item.plan, CONTINUE_BUYING_KEY)
            : openPlansFromOutsideShop(card.item.code, card.item.coverageType === "LOCAL")
        }
      />
    );

  // Show the same empty-state card while loading and when there is nothing to show.
  // Silent on error — the user can check the Orders tab for the authoritative list.
  if (isLoading || _isEmpty(cards)) {
    return (
      <View style={homeStyles.section}>
        <Text style={homeStyles.sectionTitle}>eSIMs</Text>
        <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
          <Ionicons name="cellular-outline" size={28} color={colors.cardForeground} />
          <Text style={[styles.emptyTitle, { color: colors.cardForeground }]}>
            No active eSIMs
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.cardForeground }]}>
            Purchased eSIMs will appear here
          </Text>
        </View>
      </View>
    );
  }

  if (cards.length === 1) {
    return (
      <View style={homeStyles.section}>
        <Text style={homeStyles.sectionTitle}>eSIMs</Text>
        <View style={homeStyles.fullWidthCard}>{renderCard(cards[0])}</View>
      </View>
    );
  }

  return (
    <View style={homeStyles.section}>
      <Text style={homeStyles.sectionTitle}>eSIMs</Text>
      <FlatList
        data={cards}
        renderItem={({ item }) => <View style={{ width: itemWidth }}>{renderCard(item)}</View>}
        keyExtractor={(card) => (card.kind === "esim" ? card.doc.eSimRef : CONTINUE_BUYING_KEY)}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        snapToInterval={itemWidth + HOME_CARD_SPACING}
        decelerationRate="fast"
        ItemSeparatorComponent={() => <View style={{ width: HOME_CARD_SPACING }} />}
      />
    </View>
  );
};

export default ActiveESIMsScroll;
