import React from "react";
import {
  StyleSheet,
  Image,
  View,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import Ionicons from "@expo/vector-icons/Ionicons";

import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { Palette } from "@/theme/colors";
import { getExplorerAddressBase } from "../explorer-links";
import { shortenAddress, withBasePrefix } from "../address";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";
import { logger } from "@/lib/logger";
import { ThemedView } from "@/components/themed-view";
import { ThemedText } from "@/components/themed-text";
import { DARK_TOKENS, LIGHT_TOKENS } from "@/theme/colors";

interface WalletHeroCardProps {
  address: string;
  balance?: string;
  isBalanceLoading?: boolean;
  onRefreshBalance?: () => void;
  /** Shrinks padding/typography for use as a sub-wallet card (e.g. an eSIM wallet), instead of the full-size device wallet hero. */
  compact?: boolean;
  balanceLabel?: string;
  /** Replaces the default BASE badge + logo row, e.g. with an eSIM's flag/name identity. */
  headerContent?: React.ReactNode;
  /** Rendered below the address row, e.g. a "linked to your device wallet" caption. */
  footerContent?: React.ReactNode;
  showBalance?: boolean;
  showCopy?: boolean;
  /** Distance from the card's left edge to the balance, so it can line up with content outside the card. */
  balanceInset?: number;
}

const HERO_PADDING = 24;

const createStyles = (colors: Palette) => StyleSheet.create({
  shadowContainer: {
    marginHorizontal: 8,
    borderRadius: 21,
    backgroundColor: colors.text,
    ...Platform.select({
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
        shadowColor: colors.text,
      },
    }),
  },
  gradient: {
    borderRadius: 21,
    padding: HERO_PADDING,
    overflow: "hidden",
  },
  gradientCompact: {
    borderRadius: 21,
    padding: 16,
    overflow: "hidden",
  },
  backgroundImage: {
    ...StyleSheet.absoluteFill,
    marginLeft: 70,
    width: "auto",
  },
  headerWithLogo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 16,
    backgroundColor: "transparent",
  },
  title: {
    paddingLeft: 16,
    fontSize: 22,
    fontWeight: "500",
    color: colors.text,
  },
  logo: {
    width: 32,
    height: 32,
  },
  balanceContainer: {
    backgroundColor: "transparent",
    paddingTop: 24,
    paddingLeft: 16,
  },
  balanceContainerCompact: {
    backgroundColor: "transparent",
    paddingTop: 14,
    paddingLeft: 0,
  },
  balanceAmountContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: "transparent",
  },
  currencyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginLeft: 4,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
  },
  iconContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconButton: {
    padding: 4,
  },
});

export function NetworkBadge() {
  const colors = useColors();
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: colors.itemBackground,
      }}
    >
      <ThemedText style={{ fontSize: 11, fontWeight: "700", letterSpacing: 0.5, color: colors.foreground }}>
        BASE
      </ThemedText>
    </View>
  );
}

export function WalletHeroCard({
  address,
  balance,
  isBalanceLoading,
  onRefreshBalance,
  compact,
  balanceLabel,
  headerContent,
  footerContent,
  showBalance = true,
  showCopy = true,
  balanceInset,
}: WalletHeroCardProps) {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { copied, copy } = useCopyFeedback();

  const handleAddressPress = async () => {
    if (!address) return;
    const url = `${getExplorerAddressBase()}/${address}`;
    try {
      await Linking.openURL(url);
    } catch (error) {
      logger.error('BROWSER_OPEN_FAILED', { error });
    }
  };

  return (
    <View style={{ marginVertical: compact ? 0 : 12 }}>
      <View style={styles.shadowContainer}>
        <LinearGradient
          colors={[colors.gradientDark, colors.background]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={compact ? styles.gradientCompact : styles.gradient}
        >
          <View style={styles.backgroundImage}>
            <Image
              source={require("@/assets/images/slantedBackground.png")}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          </View>
          {headerContent ?? (
            <ThemedView style={styles.headerWithLogo}>
              <NetworkBadge />
              <Image
                source={require("@/assets/images/logo.png")}
                style={styles.logo}
              />
            </ThemedView>
          )}

          {showBalance && (
            <ThemedView
              style={[
                compact ? styles.balanceContainerCompact : styles.balanceContainer,
                balanceInset !== undefined && { paddingLeft: balanceInset - HERO_PADDING },
              ]}
            >
              <ThemedText
                variant="sm"
                lightColor={LIGHT_TOKENS.text}
                darkColor={DARK_TOKENS.text}
                style={{ marginBottom: 4 }}
              >
                {balanceLabel ?? "Total balance"}
              </ThemedText>
              <View style={styles.balanceAmountContainer}>
                {isBalanceLoading ? (
                  <ActivityIndicator size="small" color={colors.text} style={{ marginRight: 4 }} />
                ) : (
                  <ThemedText
                    className={compact ? "text-[28px]" : "text-[40px]"}
                    lightColor={LIGHT_TOKENS.text}
                    darkColor={DARK_TOKENS.text}
                    style={{ marginRight: 4 }}
                  >
                    {balance === undefined ? "—" : `$${balance}`}
                  </ThemedText>
                )}
                <View style={[styles.currencyRow, { marginBottom: compact ? 6 : 8 }]}>
                  <ThemedText lightColor={LIGHT_TOKENS.text} darkColor={DARK_TOKENS.text}>
                    USD
                  </ThemedText>
                  {onRefreshBalance && (
                    <TouchableOpacity
                      onPress={onRefreshBalance}
                      disabled={isBalanceLoading}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel="Refresh wallet balance"
                    >
                      <Ionicons name="refresh-outline" size={16} color={colors.text} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </ThemedView>
          )}

          <View style={styles.addressRow}>
            <ThemedText variant="sm" lightColor={LIGHT_TOKENS.text} darkColor={DARK_TOKENS.text}>
              {withBasePrefix(shortenAddress(address))}
            </ThemedText>
            <View style={styles.iconContainer}>
              <TouchableOpacity
                onPress={handleAddressPress}
                disabled={!address}
                style={styles.iconButton}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Open wallet address in block explorer"
              >
                <Ionicons
                  name="open-outline"
                  size={16}
                  color={colors.foreground}
                />
              </TouchableOpacity>
              {showCopy && (
                <TouchableOpacity
                  onPress={() => copy(withBasePrefix(address))}
                  disabled={!address}
                  style={styles.iconButton}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  accessibilityLabel="Copy wallet address"
                >
                  <Ionicons
                    name={copied ? "checkmark" : "copy-outline"}
                    size={16}
                    color={copied ? colors.success : colors.foreground}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>
          {footerContent}
        </LinearGradient>
      </View>
    </View>
  );
}

export default WalletHeroCard;
