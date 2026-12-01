import React from "react";
import { ActivityIndicator, Pressable, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import ESIMItem, { type Esim } from "@/components/ui/esim-item";
import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { createStyles } from "../orders-styles";

// The pieces every card on the Orders screen is built from, whatever state its order is in.

export const OrderBadge = ({ label, color }: { label: string; color: string }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.orderStatusBadge, { backgroundColor: color + "22" }]}>
      <Text style={[styles.orderStatusText, { color }]}>{label}</Text>
    </View>
  );
};

export const OrderSummaryRow = ({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, { color: colors.cardForeground }]}>{label}</Text>
      <Text style={[styles.summaryValue, { color: valueColor ?? colors.cardForeground }]}>{value}</Text>
    </View>
  );
};

export const OrderAction = ({
  label,
  icon,
  onPress,
  variant = "primary",
  busy = false,
  dimmed = false,
  accessibilityLabel,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  onPress?: () => void;
  variant?: "primary" | "secondary";
  /** Shows a spinner in place of the icon and ignores taps. */
  busy?: boolean;
  dimmed?: boolean;
  accessibilityLabel?: string;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const color = variant === "primary" ? "white" : colors.cardForeground;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={busy}
      style={[
        styles.actionBtn,
        variant === "primary"
          ? { backgroundColor: colors.primary }
          : [styles.secondaryBtn, { borderColor: colors.cardForeground }],
        dimmed && { opacity: 0.6 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy }}
    >
      {busy ? <ActivityIndicator size={15} color={color} /> : <Ionicons name={icon} size={15} color={color} />}
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
};

/** The card itself: plan, badges and, when expanded, the details and the two buttons. */
export const OrderCardShell = ({
  item,
  title,
  fallbackTitle,
  badges,
  paidWithWallet,
  isExpanded,
  onToggle,
  details,
  actions,
}: {
  /** The plan to show. Without it the card shows `fallbackTitle` only. */
  item: Esim | undefined;
  title?: React.ReactNode;
  fallbackTitle: string;
  badges: React.ReactNode;
  paidWithWallet: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  details?: React.ReactNode;
  actions: React.ReactNode;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();

  const footer = (
    <View>
      <View style={styles.orderMeta}>
        {badges}
        {paidWithWallet ? (
          <Ionicons
            name="wallet-outline"
            size={14}
            color={colors.cardForeground}
            accessibilityLabel="Paid with Kokio wallet"
          />
        ) : null}
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={colors.cardForeground}
          style={{ marginLeft: "auto" }}
        />
      </View>
      {isExpanded ? (
        <View style={[styles.detailSection, { borderTopColor: colors.muted }]}>
          {details}
          <View style={styles.actionRow}>{actions}</View>
        </View>
      ) : null}
    </View>
  );

  // Pressable, not TouchableOpacity: the expand animation runs on release and on iOS
  // it can stop TouchableOpacity's fade back, leaving the card dimmed.
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ expanded: isExpanded }}
      style={styles.orderCardWrapper}
    >
      {item ? (
        <ESIMItem item={item} showBuyButton={false} footer={footer} title={title} />
      ) : (
        <View style={[styles.fallbackCard, { backgroundColor: colors.card }]}>
          <Text style={styles.fallbackTitle}>{fallbackTitle}</Text>
          {footer}
        </View>
      )}
    </Pressable>
  );
};
