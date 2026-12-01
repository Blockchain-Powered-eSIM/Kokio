import React, { Children, Fragment } from "react";
import {
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Palette } from "@/theme/colors";
import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useTheme } from "@/providers/theme-context";
import { esimDisplayName, planForOrder } from "@/features/esim/esim-display";
import { openInstallation } from "@/features/esim/esim-install";
import { colorForStatus, isTopupOrder, labelForStatus, labelForPricing } from "../order-status";
import { formatCents } from "@/lib/format";
import type { ESimDocument, PlanHistoryEntry } from "@/lib/api/bff/esim";
import type { OrderListItem } from "@/lib/api/bff/order";
import type { Esim } from "@/components/ui/esim-item";
import { CopyRow, InfoRow, LinkRow, TitleRow } from "@/components/ui/detail-rows";
import { logger } from "@/lib/logger";

export type EnrichedOrder = OrderListItem & {
  esim?: ESimDocument;
  /** Plan details for an order without an eSIM, when the app knows them. */
  orderedPlan?: Esim;
};

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: colors.overlayMedium,
    },
    sheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: 20,
      maxHeight: "88%",
    },
    handle: {
      alignSelf: "center",
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.muted,
      marginTop: 10,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: 16,
      paddingBottom: 4,
    },
    headerSpacer: {
      width: 32,
    },
    headerText: {
      flex: 1,
      alignItems: "center",
      paddingHorizontal: 12,
    },
    title: {
      fontSize: 17,
      fontWeight: "600",
      color: colors.text,
    },
    subtitle: {
      fontSize: 13,
      color: colors.inactive,
      marginTop: 2,
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
    },
    section: {
      marginTop: 20,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: "600",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      color: colors.inactive,
      marginBottom: 8,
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
  });

function openUrl(url: string) {
  Linking.openURL(url).catch((err) => logger.error("PURCHASE_LINK_OPEN_FAILED", { err }));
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

const PlanRow = ({ entry }: { entry: PlanHistoryEntry }) => {
  const dataText = entry.isUnlimited ? "Unlimited" : entry.data ? `${entry.data} GB` : null;
  const purchased = new Date(entry.purchaseDate).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const meta = [dataText, entry.validity ? `${entry.validity} days` : null, purchased]
    .filter(Boolean)
    .join(" · ");

  return <TitleRow title={entry.serviceRegionName ?? entry.planId} meta={meta} />;
};

interface PurchaseDetailsSheetProps {
  visible: boolean;
  onClose: () => void;
  order: EnrichedOrder;
  lpa: string | null;
}

export default function PurchaseDetailsSheet({
  visible,
  onClose,
  order,
  lpa,
}: PurchaseDetailsSheetProps) {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const invoiceUrl = order.stripeInvoiceUrl ?? null;
  // idempotencyKey is the correlation id equivalent on OrderListItem.
  const supportRef = order.idempotencyKey ?? order.orderId ?? null;
  const subtitle = order.esim ? esimDisplayName(order.esim) : (order.orderedPlan?.serviceRegionName ?? null);
  const plan = order.esim ? planForOrder(order.esim, order.orderId) : undefined;
  const pricing = order.pricing ?? null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerSpacer} />
            <View style={styles.headerText}>
              <Text style={styles.title}>Purchase details</Text>
              {subtitle ? (
                <Text style={[styles.subtitle, !isDark && { color: colors.text }]} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close purchase details"
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
            <Section title="Identifiers">
              {order.iccid ? <CopyRow label="ICCID" value={order.iccid} /> : null}
              {supportRef ? <CopyRow label="Reference" value={supportRef} /> : null}
              {lpa ? (
                <LinkRow
                  label="Installation Guide"
                  onPress={() => {
                    onClose();
                    openInstallation(lpa);
                  }}
                />
              ) : null}
            </Section>

            <Section title="Payment">
              {order.paymentMethod ? (
                <InfoRow label="Method" value={labelForPricing(order.pricing, order.paymentMethod)} />
              ) : null}
              {pricing ? (
                <InfoRow label="List price" value={formatCents(pricing.listPriceCents)} />
              ) : null}
              {pricing && pricing.codeDiscountCents > 0 ? (
                <InfoRow
                  label={pricing.code ? `${pricing.codeKind === "REFERRAL" ? "Referral" : "Coupon"} ${pricing.code}` : "Discount"}
                  value={`-${formatCents(pricing.codeDiscountCents)}`}
                />
              ) : null}
              {pricing && pricing.creditAppliedCents > 0 ? (
                <InfoRow label="Store credit" value={`-${formatCents(pricing.creditAppliedCents)}`} />
              ) : null}
              {pricing ? (
                <InfoRow label="Amount paid" value={formatCents(pricing.railAmountCents)} />
              ) : null}
              {order.orderStatus ? (
                <InfoRow
                  label="Status"
                  value={labelForStatus(order.orderStatus)}
                  valueColor={colorForStatus(order.orderStatus)}
                />
              ) : null}
              {invoiceUrl ? <LinkRow label="Invoice" onPress={() => openUrl(invoiceUrl)} /> : null}
            </Section>

            <Section title="Plan">
              {order.isNewESim != null ? (
                <InfoRow label="Type" value={isTopupOrder(order) ? "Top-up" : "New eSIM"} />
              ) : null}
              {plan ? <PlanRow entry={plan} /> : null}
            </Section>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
