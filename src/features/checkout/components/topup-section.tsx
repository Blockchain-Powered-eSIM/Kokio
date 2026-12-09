import React from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ThemedText } from "@/components/themed-text";
import CountryFlag, { type CoverageType } from "@/components/ui/country-flag";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { ESimDocument } from "@/lib/api/bff/esim";
import { esimDocToDisplayItem } from "@/features/esim/esim-display";
import { createStyles } from "../checkout-styles";

// Shows the top-up compatibility check and, when a match exists, the row that
// opens the picker for which eSIM to top up. Shows nothing when there is no match.
export const TopupSection = ({
  isChecking,
  isCompatible,
  buildTopupEsimLabel,
  applyAsTopup,
  compatibleTopUpEsimRef,
  selectedTopupDoc,
  onOpenPicker,
}: {
  isChecking: boolean;
  isCompatible: boolean;
  buildTopupEsimLabel: (eSimRef: string, iccid?: string) => string;
  applyAsTopup: boolean;
  compatibleTopUpEsimRef: string | undefined;
  selectedTopupDoc: ESimDocument | undefined;
  onOpenPicker: () => void;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { isDark } = useTheme();

  return (
    <>
      {isChecking && (
        <View style={{ marginTop: 16, flexDirection: "row", alignItems: "center" }}>
          <ActivityIndicator size="small" color={isDark ? colors.foreground : colors.text} />
          <ThemedText style={{ marginLeft: 8, color: isDark ? colors.mutedForeground : colors.text }}>
            Checking top-up compatibility…
          </ThemedText>
        </View>
      )}
      {!isChecking && isCompatible && (
        <View style={{ marginTop: 16 }}>
          <Text style={{ color: isDark ? colors.foreground : colors.text, fontSize: 13 }} numberOfLines={1}>
            <ThemedText style={{ fontSize: 13 }} bold>Top Up: </ThemedText>
            Apply this plan as top up, else disable to buy a new one
          </Text>
          <TouchableOpacity
            onPress={onOpenPicker}
            style={[
              styles.topupOptionRow,
              { backgroundColor: applyAsTopup ? colors.primary : colors.inputBackground },
            ]}
            accessibilityRole="button"
            accessibilityLabel={
              applyAsTopup && compatibleTopUpEsimRef
                ? `Change top-up eSIM, currently ${buildTopupEsimLabel(compatibleTopUpEsimRef)}`
                : "Choose an eSIM to top up"
            }
          >
            {applyAsTopup && selectedTopupDoc && (() => {
              const display = esimDocToDisplayItem(selectedTopupDoc);
              return (
                <CountryFlag
                  size={24}
                  style={{ borderRadius: 2 }}
                  flagUrl={display.serviceRegionFlag ?? ""}
                  coverageType={display.coverageType as CoverageType}
                  serviceRegionName={display.serviceRegionName}
                />
              );
            })()}
            <ThemedText
              style={[
                styles.topupOptionText,
                { color: applyAsTopup ? colors.primaryForeground : colors.foreground },
              ]}
              numberOfLines={1}
            >
              {applyAsTopup && compatibleTopUpEsimRef ? buildTopupEsimLabel(compatibleTopUpEsimRef) : "New eSIM"}
            </ThemedText>
            <Ionicons
              name="chevron-down"
              size={16}
              color={applyAsTopup ? colors.primaryForeground : colors.mutedForeground}
            />
          </TouchableOpacity>
        </View>
      )}
    </>
  );
};
