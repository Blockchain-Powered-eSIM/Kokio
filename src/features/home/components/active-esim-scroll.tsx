import React from "react";
import { ActivityIndicator, View, Text, FlatList, StyleSheet, Dimensions, Platform, TouchableOpacity, Linking } from "react-native";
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
import { esimDocToDisplayItem, remainingData } from "@/features/esim/esim-display";
import { openInstallation } from "@/features/esim/esim-install";
import { logger } from "@/lib/logger";

// ─── Constants ────────────────────────────────────────────────────────────────

// eSIMs visible to the user in the active scroll: provisioned (not yet installed) and installed (in use).
// UNAVAILABLE and DEACTIVATED are omitted.
const ACTIVE_STATUSES: Set<string> = new Set(['RELEASED', 'INSTALLED']);

const SCREEN_WIDTH = Dimensions.get("window").width;
const ITEM_WIDTH   = SCREEN_WIDTH * 0.9;
const SPACING      = 8;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function purchasedAtMs(doc: ESimDocument): number {
  return doc.createdAt ? new Date(doc.createdAt).getTime() : 0;
}

// LPA string: prefer the smdpAddress+matchingId pair from the live eSIM doc
// (authoritative); fall back to the qrcode stored on installationDetails.
function buildLpa(doc: ESimDocument): string | null {
  if (doc.smdpAddress && doc.matchingId) {
    return `LPA:1$${doc.smdpAddress}$${doc.matchingId}`;
  }
  return doc.installationDetails?.qrcode ?? null;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      marginVertical: 12,
    },
    title: {
      fontSize: 16,
      color: colors.text,
      paddingLeft: 20,
    },
    listContainer: {
      paddingHorizontal: SPACING,
    },
    itemWrapper: {
      width: ITEM_WIDTH,
    },
    // Matches the Hero/Wallet home cards' own marginHorizontal convention
    // (Theme.spacing.sm = 8), so a single eSIM spans the same full width
    // instead of the narrower 90%-of-screen card used for the scroll.
    singleItemWrapper: {
      marginHorizontal: SPACING,
    },
    emptyCard: {
      marginHorizontal: SPACING,
      marginTop: 8,
      backgroundColor: colors.card,
      borderRadius: 18,
      paddingVertical: 12,
      paddingHorizontal: 16,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    emptyIcon: {
      fontSize: 24,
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
    // Same height for the install button and the data-remaining block, so cards in the row line up.
    footer: {
      marginTop: 8,
      minHeight: 34,
      justifyContent: "center",
    },
    quickInstallBtn: {
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 18,
      borderRadius: 16,
    },
    quickInstallText: {
      fontSize: 14,
      fontWeight: "800",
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
    usageBarTrack: {
      height: 8,
      borderRadius: 4,
      overflow: "hidden",
      marginTop: 6,
    },
    usageBarFill: {
      height: 8,
      borderRadius: 4,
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
  const colors = useColors();
  const { isDark } = useTheme();

  const isInstalled = doc.activationStatus === "INSTALLED";
  const lpa = buildLpa(doc);
  const remaining = remainingData(doc, { usage, isLoading: usageLoading, isError: usageIsError });

  // Usage bar: green above 40% remaining, amber above 15%, red below.
  const usageRatio = usage?.remaining && usage?.total ? usage.remaining / usage.total : null;
  const usageBarColor =
    usageRatio == null
      ? colors.primary
      : usageRatio > 0.4
        ? colors.success
        : usageRatio > 0.15
          ? colors.warning
          : colors.destructive;
  const usageFillPct = usageRatio == null ? 0 : Math.min(100, usageRatio * 100);

  const handleQuickInstall = async () => {
    if (!lpa) return;
    const appleUrl = `https://esimsetup.apple.com/esim_qrcode_provisioning?carddata=${lpa}`;
    try {
      await Linking.openURL(appleUrl);
    } catch (err) {
      logger.error("ESIM_QUICK_INSTALL_FAILED", { err });
    }
  };

  const footer = isInstalled ? (
    <View style={styles.footer}>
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
            style={[
              styles.quickInstallBtn,
              { backgroundColor: isDark && Platform.OS === "android" ? colors.shopCta : colors.primary },
            ]}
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
            <Text style={[styles.quickInstallText, { color: colors.primaryForeground }]}>Buy again</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {remaining.isLive && !usage?.isUnlimited && usage?.remaining != null && usage?.total != null ? (
        <View style={[styles.usageBarTrack, { backgroundColor: colors.muted }]}>
          <View
            style={[
              styles.usageBarFill,
              { width: `${usageFillPct}%`, backgroundColor: usageBarColor },
            ]}
          />
        </View>
      ) : null}
    </View>
  ) : !lpa ? null : Platform.OS === "ios" ? (
    <TouchableOpacity
      style={[styles.footer, styles.quickInstallBtn, { backgroundColor: colors.primary }]}
      onPress={handleQuickInstall}
      accessibilityRole="button"
      accessibilityLabel="Quick install this eSIM"
    >
      <Ionicons name="download-outline" size={15} color={colors.primaryForeground} />
      <Text style={[styles.quickInstallText, { color: colors.primaryForeground }]}>Quick install</Text>
    </TouchableOpacity>
  ) : (
    <TouchableOpacity
      style={[
        styles.footer,
        styles.quickInstallBtn,
        { backgroundColor: isDark ? colors.shopCta : colors.primary },
      ]}
      onPress={() => openInstallation(lpa)}
      accessibilityRole="button"
      accessibilityLabel="Install this eSIM"
    >
      <Ionicons name="download-outline" size={15} color={colors.primaryForeground} />
      <Text style={[styles.quickInstallText, { color: colors.primaryForeground }]}>Install eSIM</Text>
    </TouchableOpacity>
  );

  return (
    <ESIMItem
      item={esimDocToDisplayItem(doc)}
      showBuyButton={false}
      onPress={onPress}
      footer={footer}
      title={<EsimLabelEditor doc={doc} color={colors.cardForeground} />}
    />
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

// No props — self-fetching via useEsims().
const ActiveESIMsScroll = () => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();

  const { esims, isLoading } = useEsims();
  const { buyAgain, loadingKey } =useBuyAgain();

  const activeEsims = esims
    .filter((e) => ACTIVE_STATUSES.has(e.activationStatus))
    .sort((a, b) => purchasedAtMs(b) - purchasedAtMs(a));
  const hasInstalled = activeEsims.some((e) => e.activationStatus === "INSTALLED");

  // One call for every card's usage instead of one GET per card.
  const { usageByEsimRef, isLoading: usageLoading, isError: usageIsError } =
    useAllEsimUsage(hasInstalled);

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

  // Show the same empty-state card while loading and when no active eSIMs exist.
  // Silent on error — the user can check the Orders tab for the authoritative list.
  if (isLoading || _isEmpty(activeEsims)) {
    return (
      <View style={styles.container}>
        <Text style={[styles.title, { color: colors.text }]}>eSIMs</Text>
        <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
          <Text style={styles.emptyIcon}>📶</Text>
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

  if (activeEsims.length === 1) {
    const doc = activeEsims[0];
    return (
      <View style={styles.container}>
        <Text style={styles.title}>eSIMs</Text>
        <View style={styles.singleItemWrapper}>
          <HomeEsimCard
            doc={doc}
            onPress={handleESIMPress(doc)}
            onBuyAgain={() => buyAgain(doc.planHistory.at(-1), doc.eSimRef)}
            isBuyAgainLoading={loadingKey === doc.eSimRef}
            usage={usageByEsimRef[doc.eSimRef]}
            usageLoading={usageLoading}
            usageIsError={usageIsError}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>eSIMs</Text>
      <FlatList
        data={activeEsims}
        renderItem={({ item }) => (
          <View style={styles.itemWrapper}>
            <HomeEsimCard
              doc={item}
              onPress={handleESIMPress(item)}
              onBuyAgain={() => buyAgain(item.planHistory.at(-1), item.eSimRef)}
              isBuyAgainLoading={loadingKey === item.eSimRef}
              usage={usageByEsimRef[item.eSimRef]}
              usageLoading={usageLoading}
              usageIsError={usageIsError}
            />
          </View>
        )}
        keyExtractor={(item) => item.eSimRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        snapToInterval={ITEM_WIDTH + SPACING}
        decelerationRate="fast"
        ItemSeparatorComponent={() => <View style={{ width: SPACING }} />}
      />
    </View>
  );
};

export default ActiveESIMsScroll;
