import React, { Children, Fragment, useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import type { Palette } from "@/theme/colors";
import { ContactAvatar } from "@/features/contacts/components/contact-avatar";
import { CopyRow } from "@/components/ui/detail-rows";
import { PillButton } from "@/components/ui/pill-button";
import { shortenAddress } from "./address";
import { openAddressInExplorer, openTxInExplorer } from "./explorer-links";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";
import { useThemedStyles } from "@/hooks/use-themed-styles";

interface TransactionParams {
  id?: string;
  name?: string;
  walletId?: string;
  type?: string;
  statusLabel?: string;
  status?: string;
  amount?: string;
  ethAmount?: string;
  dateTime?: string;
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 24,
      paddingBottom: 32,
      gap: 24,
    },
    empty: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      backgroundColor: colors.background,
    },
    emptyText: {
      fontFamily: "Lexend",
      fontSize: 14,
      color: colors.mutedForeground,
    },
    hero: {
      alignItems: "center",
      gap: 8,
    },
    walletBadge: {
      width: 64,
      height: 64,
      borderRadius: 32,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
    },
    heroName: {
      fontFamily: "Lexend",
      fontSize: 16,
      color: colors.text,
    },
    heroAmount: {
      fontFamily: "Lexend-SemiBold",
      fontSize: 32,
      marginTop: 4,
    },
    heroSub: {
      fontFamily: "Lexend",
      fontSize: 14,
      color: colors.mutedForeground,
    },
    heroLabel: {
      fontFamily: "Lexend",
      fontSize: 14,
      color: colors.foreground,
    },
    pill: {
      marginTop: 4,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 999,
    },
    pillText: {
      fontFamily: "Lexend-Medium",
      fontSize: 12,
      textTransform: "capitalize",
    },
    section: {
      gap: 8,
    },
    sectionTitle: {
      fontFamily: "Lexend-SemiBold",
      fontSize: 12,
      letterSpacing: 0.4,
      textTransform: "uppercase",
      color: colors.inactive,
      marginLeft: 4,
    },
    card: {
      borderRadius: 16,
      backgroundColor: colors.surface,
      overflow: "hidden",
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.muted,
      marginHorizontal: 16,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 12,
    },
    rowLabel: {
      fontFamily: "Lexend",
      fontSize: 14,
      color: colors.inactive,
    },
    rowValue: {
      flexShrink: 1,
      fontFamily: "Lexend-Medium",
      fontSize: 14,
      color: colors.text,
      textAlign: "right",
    },
  });

// Only a real on-chain transaction hash (32 bytes) can be opened on a block
// explorer. `tx.id` isn't always one - the local wallet-activity log (see
// wallet-activity.ts, feeding transactions-screen.tsx's list) stamps its own
// entries with a synthetic `${timestamp}-${random}` id, not a tx hash. Only
// a transaction reached straight from a just-completed send (send-to-contact-screen.tsx,
// which sets `id` to the real `receipt.receipt.transactionHash`) has a real one.
const TX_HASH_PATTERN = /^0x[0-9a-fA-F]{64}$/;

function parseTransaction(raw: string | undefined): TransactionParams | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as TransactionParams) : null;
  } catch {
    return null;
  }
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { isDark } = useTheme();
  const rows = Children.toArray(children);
  if (rows.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, !isDark && { color: colors.text }]}>{title}</Text>
      <View style={styles.card}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <View style={styles.divider} /> : null}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
};

const TransactionDetails = () => {
  const colors = useColors();
  const { isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { transaction } = useLocalSearchParams<{ transaction?: string | string[] }>();

  const transactionString = Array.isArray(transaction) ? transaction[0] : transaction;
  const tx = useMemo(() => parseTransaction(transactionString), [transactionString]);

  if (!tx) {
    return (
      <View style={styles.empty}>
        <Ionicons name="receipt-outline" size={40} color={isDark ? colors.mutedForeground : colors.text} />
        <Text style={[styles.emptyText, !isDark && { color: colors.text }]}>Transaction details unavailable</Text>
      </View>
    );
  }

  const received = tx.type === "received";
  // The other side can be a person or a contract, so it is never called a wallet.
  const addressLabel = received ? "From" : tx.type === "sent" ? "To" : "Address";
  const directionLabel = tx.statusLabel ?? tx.type;
  const status = tx.status?.toLowerCase();
  const isRealTxHash = !!tx.id && TX_HASH_PATTERN.test(tx.id);

  // The wallet being created has no amount or transaction of its own, so its address stands in for both.
  const isSetup = tx.type === "setup";
  const txHash = isRealTxHash ? tx.id : undefined;
  const openExplorer = txHash
    ? () => openTxInExplorer(txHash)
    : isSetup && tx.walletId
      ? () => openAddressInExplorer(tx.walletId!)
      : undefined;

  const pill =
    status === "completed"
      ? { text: colors.success, background: colors.successBackground }
      : status === "failed"
        ? { text: colors.destructive, background: colors.destructiveBackground }
        : status === "pending"
          ? { text: colors.warning, background: colors.surface }
          : { text: colors.mutedForeground, background: colors.surface };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        {tx.name ? (
          <>
            <ContactAvatar seed={tx.name} alias={tx.name} size={64} />
            <Text style={styles.heroName} numberOfLines={1}>{tx.name}</Text>
          </>
        ) : (
          <View style={styles.walletBadge}>
            <Ionicons name="wallet-outline" size={30} color={colors.foreground} />
          </View>
        )}
        {tx.amount ? (
          <Text style={[styles.heroAmount, { color: received ? colors.success : colors.text }]}>
            {tx.amount}
          </Text>
        ) : null}
        {isSetup && tx.walletId ? (
          <Text style={[styles.heroLabel, { color: colors.text }]}>{shortenAddress(tx.walletId)}</Text>
        ) : null}
        {tx.ethAmount ? <Text style={[styles.heroSub, !isDark && { color: colors.text }]}>{tx.ethAmount}</Text> : null}
        {directionLabel ? <Text style={[styles.heroLabel, !isDark && { color: colors.text }]}>{directionLabel}</Text> : null}
        {tx.status ? (
          <View style={[styles.pill, { backgroundColor: pill.background }]}>
            <Text style={[styles.pillText, { color: pill.text }]}>{tx.status}</Text>
          </View>
        ) : null}
      </View>

      <Section title="Details">
        {tx.walletId ? <CopyRow label={addressLabel} value={tx.walletId} /> : null}
        {tx.dateTime ? <InfoRow label="Date and Time" value={tx.dateTime} /> : null}
        {tx.status ? <InfoRow label="Status" value={tx.status} /> : null}
        {txHash ? <CopyRow label="Transaction ID" value={txHash} /> : null}
      </Section>

      {openExplorer ? (
        <PillButton variant="outline" onPress={openExplorer}>
          View on block explorer
        </PillButton>
      ) : null}
    </ScrollView>
  );
};

export default TransactionDetails;
