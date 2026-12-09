import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/providers/theme-context";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import type { Palette } from "@/theme/colors";
import CountryFlag from "@/components/ui/country-flag";
import { NO_VALUE } from "@/lib/format";

export type CountryNetworkEntry = {
  countryCode?: string;
  countryName?: string;
  networks?: { name?: string; type?: string }[];
};

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.muted,
      gap: 12,
    },
    leftCol: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    countryName: {
      flex: 1,
      fontSize: 14,
      fontWeight: "500",
      color: colors.text,
    },
    rightCol: {
      flex: 1,
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "flex-end",
      alignItems: "center",
      gap: 4,
    },
    networkTag: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.itemBackground,
      borderRadius: 5,
      paddingHorizontal: 7,
      paddingVertical: 3,
      gap: 3,
    },
    networkName: {
      fontSize: 12,
      color: colors.mutedForeground,
    },
    networkType: {
      fontSize: 10,
      fontWeight: "700",
      color: colors.highlight,
    },
  });

export const CoverageRow = ({
  entry,
}: {
  entry: CountryNetworkEntry;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { isDark } = useTheme();
  const bareTextColor = isDark ? colors.mutedForeground : colors.text;
  const networks = entry.networks ?? [];
  return (
    <View style={styles.row}>
      {/* Left: flag + country name */}
      <View style={styles.leftCol}>
        {entry.countryCode ? (
          <CountryFlag isoCode={entry.countryCode} size={18} style={{ borderRadius: 2 }} />
        ) : (
          <View style={{ width: 30, height: 18 }} />
        )}
        <Text style={styles.countryName} numberOfLines={2}>
          {entry.countryName ?? entry.countryCode ?? NO_VALUE}
        </Text>
      </View>

      {/* Right: network tags */}
      <View style={styles.rightCol}>
        {networks.length === 0 ? (
          <Text style={[styles.networkName, { color: bareTextColor }]}>{NO_VALUE}</Text>
        ) : (
          networks.map((net, i) => (
            <View key={i} style={styles.networkTag}>
              <Text style={styles.networkName}>{net.name}</Text>
              {net.type ? (
                <Text style={styles.networkType}>{net.type}</Text>
              ) : null}
            </View>
          ))
        )}
      </View>
    </View>
  );
};
