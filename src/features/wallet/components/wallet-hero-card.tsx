import React from "react";
import {
  StyleSheet,
  Image,
  View,
  Platform,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import Ionicons from "@expo/vector-icons/Ionicons";

import { getExplorerAddressBase } from "../explorer-links";
import { shortenAddress, withBasePrefix } from "../address";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";
import { useTheme } from "@/providers/theme-context";
import { logger } from "@/lib/logger";
import { ThemedText } from "@/components/themed-text";

interface WalletHeroCardProps {
  address: string;
  balance?: string;
  isBalanceLoading?: boolean;
  /** Shrinks padding/typography for use as a sub-wallet card (e.g. an eSIM wallet), instead of the full-size device wallet hero. */
  compact?: boolean;
  balanceLabel?: string;
  /** Replaces the default BASE badge + logo row, e.g. with an eSIM's flag/name identity. */
  headerContent?: React.ReactNode;
  /** Rendered below the address row, e.g. a "linked to your device wallet" caption. */
  footerContent?: React.ReactNode;
  /** Shown on the right, beside everything else, e.g. an eSIM's flag. */
  trailingContent?: React.ReactNode;
  showBalance?: boolean;
  /** Tapping the address copies it. */
  showCopy?: boolean;
  /** Distance from the card's left edge to the balance, so it can line up with content outside the card. */
  balanceInset?: number;
  /** Shows the balance as $•••• and an eye button to switch, when `onToggleBalanceHidden` is given. */
  balanceHidden?: boolean;
  onToggleBalanceHidden?: () => void;
}

const HERO_PADDING = 24;
const DEFAULT_CONTENT_PADDING = 16;
const HIDDEN_BALANCE = "$••••";

// Deep navy in both themes, a little darker on the black dark-mode page.
const NAVY_TOP = "#24506A";
const NAVY_BOTTOM_LIGHT = "#1A3D4F";
const NAVY_BOTTOM_DARK = "#152F3D";

/** Text colours on the wallet card, for content passed in through headerContent / footerContent. */
export const WALLET_CARD_TEXT = "#FFFFFF";
export const WALLET_CARD_TEXT_MUTED = "rgba(255, 255, 255, 0.75)";

const styles = StyleSheet.create({
  shadowContainer: {
    marginHorizontal: 8,
    borderRadius: 21,
    backgroundColor: NAVY_BOTTOM_LIGHT,
    ...Platform.select({
      ios: {
        shadowColor: NAVY_BOTTOM_LIGHT,
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.18,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
        shadowColor: NAVY_BOTTOM_LIGHT,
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
  withTrailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  body: {
    flexGrow: 1,
    flexShrink: 1,
  },
  headerWithLogo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 28,
  },
  logo: {
    width: 32,
    height: 32,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  eyeButton: {
    width: 28,
    height: 28,
    marginVertical: -6,
    alignItems: "center",
    justifyContent: "center",
  },
  amount: {
    marginTop: 4,
    minHeight: 44,
    justifyContent: "center",
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});

export function NetworkBadge() {
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: "rgba(255, 255, 255, 0.16)",
      }}
    >
      <ThemedText style={{ fontSize: 11, fontWeight: "700", letterSpacing: 0.5, color: WALLET_CARD_TEXT }}>
        BASE
      </ThemedText>
    </View>
  );
}

export function WalletHeroCard({
  address,
  balance,
  isBalanceLoading,
  compact,
  balanceLabel,
  headerContent,
  footerContent,
  trailingContent,
  showBalance = true,
  showCopy = true,
  balanceInset,
  balanceHidden = false,
  onToggleBalanceHidden,
}: WalletHeroCardProps) {
  const { isDark } = useTheme();
  const { copied, copy } = useCopyFeedback();
  const contentPadding = compact ? 0 : balanceInset !== undefined ? balanceInset - HERO_PADDING : DEFAULT_CONTENT_PADDING;
  const shownAddress = withBasePrefix(shortenAddress(address));

  const handleExplorerPress = async () => {
    if (!address) return;
    try {
      await Linking.openURL(`${getExplorerAddressBase()}/${address}`);
    } catch (error) {
      logger.error('BROWSER_OPEN_FAILED', { error });
    }
  };

  const balanceText = balance === undefined ? "—" : balanceHidden ? HIDDEN_BALANCE : `$${balance}`;

  return (
    <View style={{ marginVertical: compact ? 0 : 12 }}>
      <View style={styles.shadowContainer}>
        <LinearGradient
          colors={[NAVY_TOP, isDark ? NAVY_BOTTOM_DARK : NAVY_BOTTOM_LIGHT]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.6, y: 1 }}
          style={[compact ? styles.gradientCompact : styles.gradient, trailingContent ? styles.withTrailing : null]}
        >
          <View style={styles.body}>
          {headerContent ?? (
            <View style={styles.headerWithLogo}>
              <NetworkBadge />
              <Image source={require("@/assets/images/logo.png")} style={styles.logo} />
            </View>
          )}

          {showBalance && (
            <View style={{ paddingLeft: contentPadding }}>
              <View style={styles.labelRow}>
                <ThemedText variant="sm" style={{ color: WALLET_CARD_TEXT }}>
                  {balanceLabel ?? "Total balance"}
                </ThemedText>
                {onToggleBalanceHidden && (
                  <TouchableOpacity
                    onPress={onToggleBalanceHidden}
                    style={styles.eyeButton}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={balanceHidden ? "Show balance" : "Hide balance"}
                  >
                    <Ionicons name={balanceHidden ? "eye-off-outline" : "eye-outline"} size={18} color={WALLET_CARD_TEXT} />
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.amount}>
                {isBalanceLoading ? (
                  <ActivityIndicator size="small" color={WALLET_CARD_TEXT} style={{ alignSelf: "flex-start" }} />
                ) : (
                  <ThemedText className={compact ? "text-[28px]" : "text-[40px]"} style={{ color: WALLET_CARD_TEXT }}>
                    {balanceText}
                  </ThemedText>
                )}
              </View>
            </View>
          )}

          <View style={[styles.addressRow, { paddingLeft: contentPadding, marginTop: compact ? 14 : 24 }]}>
            {/* Tapping the address copies it; the text briefly turns into "Copied". */}
            <Pressable
              onPress={() => copy(withBasePrefix(address))}
              disabled={!showCopy || !address}
              hitSlop={10}
              accessibilityRole={showCopy ? "button" : "text"}
              accessibilityLabel={showCopy ? `Copy wallet address ${shownAddress}` : shownAddress}
            >
              <ThemedText variant="sm" style={{ color: WALLET_CARD_TEXT }}>
                {copied ? "✓ Copied" : shownAddress}
              </ThemedText>
            </Pressable>
            <TouchableOpacity
              onPress={handleExplorerPress}
              disabled={!address}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Open wallet address in block explorer"
            >
              <Ionicons name="open-outline" size={16} color={WALLET_CARD_TEXT} />
            </TouchableOpacity>
          </View>
          {footerContent}
          </View>
          {trailingContent}
        </LinearGradient>
      </View>
    </View>
  );
}

export default WalletHeroCard;
