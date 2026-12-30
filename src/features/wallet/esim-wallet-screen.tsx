import React from "react";
import { View, ScrollView } from "react-native";
import { useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import CountryFlag, { type CoverageType } from "@/components/ui/country-flag";
import EsimLabelEditor from "@/features/esim/components/esim-label-editor";
import { WALLET_CARD_TEXT, WALLET_CARD_TEXT_MUTED, WalletHeroCard } from "./components/wallet-hero-card";
import { useColors } from "@/hooks/use-colors";
import { cardBorderStyle } from "@/components/ui/card";
import { useEsims } from "@/features/esim/hooks/use-esims";
import { esimDocToDisplayItem } from "@/features/esim/esim-display";
import { NO_VALUE, unlimitedLabel } from "@/lib/format";

export default function EsimWalletScreen() {
  const colors = useColors();
  const { esimId } = useLocalSearchParams<{ esimId: string; name?: string }>();
  const { esims } = useEsims();

  const doc = esims.find((e) => e.esimId === esimId);

  if (!doc) {
    return (
      <ThemedView style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <ThemedText>This eSIM wallet couldn&apos;t be found.</ThemedText>
      </ThemedView>
    );
  }

  if (!doc.esimId) {
    return (
      <ThemedView style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <ThemedText>This eSIM doesn&apos;t have a wallet yet.</ThemedText>
      </ThemedView>
    );
  }

  const display = esimDocToDisplayItem(doc);
  const dataLabel = display.isUnlimited ? unlimitedLabel(display.unlimitedTier) : display.data ? `${display.data} GB` : null;
  const attachedEsim = [dataLabel, display.serviceRegionName].filter(Boolean).join(" · ") || NO_VALUE;

  const deployedDate = doc.createdAt
    ? new Date(doc.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : "-";

  const meta: [string, string][] = [
    ["Owned by", "Kokio wallet"],
    ["Network", "Base"],
    ["Deployed", deployedDate],
    ["Attached eSIM", attachedEsim],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <WalletHeroCard
          address={doc.esimId}
          compact
          showBalance={false}
          headerContent={<EsimLabelEditor doc={doc} color={WALLET_CARD_TEXT} />}
          trailingContent={
            <CountryFlag
              size={64}
              style={{ borderRadius: 6 }}
              flagUrl={display.serviceRegionFlag ?? ""}
              coverageType={display.coverageType as CoverageType}
              serviceRegionName={display.serviceRegionName}
            />
          }
          footerContent={
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 12 }}>
              <Ionicons name="link-outline" size={14} color={WALLET_CARD_TEXT_MUTED} />
              <ThemedText style={{ fontSize: 13, color: WALLET_CARD_TEXT_MUTED }}>
                Linked to this Kokio wallet
              </ThemedText>
            </View>
          }
        />

        <ThemedView darkColor={colors.card} lightColor={colors.card} style={[cardBorderStyle(colors), { borderRadius: 21, paddingHorizontal: 16, marginTop: 14 }]}>
          {meta.map(([k, v], i) => (
            <View
              key={k}
              style={{
                flexDirection: "row", justifyContent: "space-between", paddingVertical: 14, gap: 12,
                borderBottomWidth: i < meta.length - 1 ? 1 : 0, borderBottomColor: colors.border,
              }}
            >
              <ThemedText style={{ color: colors.cardForeground, fontSize: 14 }}>{k}</ThemedText>
              {/* A long value, such as the plan and country, wraps inside the card. */}
              <ThemedText bold style={{ fontSize: 14, color: colors.cardForeground, flexShrink: 1, textAlign: "right" }}>{v}</ThemedText>
            </View>
          ))}
        </ThemedView>
      </ScrollView>

    </View>
  );
}
