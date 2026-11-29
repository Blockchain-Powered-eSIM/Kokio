import React from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, Platform, Pressable, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useEsimUsage } from "@/features/esim/hooks/use-esim-usage";
import type { ESimDocument } from "@/lib/api/bff/esim";
import ESIMItem from "@/components/ui/esim-item";
import type { Esim } from "@/components/ui/esim-item";
import EsimLabelEditor from "@/features/esim/components/esim-label-editor";
import { esimDisplayName, esimDocToDisplayItem } from "@/features/esim/esim-display";
import { colorForStatus, isUserActionableManualReview, labelForStatus } from "../order-status";
import { createStyles } from "../orders-styles";
import { CopyRow, type EnrichedOrder } from "./purchase-details-sheet";

type ActivationStatus = ESimDocument["activationStatus"];

const ESIM_STATUS_LABEL: Record<ActivationStatus, string> = {
  RELEASED:    "Ready to Install",
  INSTALLED:   "Active",
  UNAVAILABLE: "Unavailable",
  DEACTIVATED: "Deactivated",
};

export const OrderCard = ({
  order,
  onInstall,
  isExpanded,
  onToggle,
  onShowDetails,
}: {
  order: EnrichedOrder;
  onInstall?: (lpa: string) => void;
  isExpanded: boolean;
  onToggle: () => void;
  onShowDetails: (lpa: string | null) => void;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const router = useRouter();

  const statusColor = colorForStatus(order.orderStatus);

  const isInstalled = order.esim?.activationStatus === "INSTALLED";
  const esimWalletId = order.esim?.esimId ?? null;

  const openEsimWallet = () => {
    if (!esimWalletId || !order.esim) return;
    router.push({
      pathname: "/(tabs)/orders/esim-wallet",
      params: { esimId: esimWalletId, name: esimDisplayName(order.esim) },
    });
  };

  const ESIM_STATUS_COLOR: Record<ActivationStatus, string> = {
    RELEASED:    colors.info,
    INSTALLED:   colors.success,
    UNAVAILABLE: colors.warning,
    DEACTIVATED: colors.destructive,
  };

  const canHaveUsage =
    order.esim?.activationStatus === "RELEASED" || order.esim?.activationStatus === "INSTALLED";
  const { usage, isLoading: usageLoading, isError: usageIsError, usageUnavailable } =
    useEsimUsage(isExpanded && canHaveUsage ? order.eSimRef : undefined);

  // True once the vendor returns real usage data, not just activationStatus.
  const hasConfirmedInstall = isInstalled || (!!usage && usage.usageError == null);

  const remainingDataText = !hasConfirmedInstall
    ? "—"
    : usageLoading
      ? "Loading…"
      : usageIsError || usageUnavailable
        ? "Unavailable"
        : usage?.isUnlimited
          ? "Unlimited"
          : usage?.remaining != null
            ? `${usage.remaining.toFixed(2)} GB`
            : "—";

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

  // LPA string: prefer the smdpAddress+matchingId pair from the live eSIM doc
  // (authoritative); fall back to the qrcode stored on installationDetails.
  const lpa =
    order.esim?.smdpAddress && order.esim?.matchingId
      ? `LPA:1$${order.esim.smdpAddress}$${order.esim.matchingId}`
      : order.esim?.installationDetails?.qrcode ?? null;

  // Based on status, not usage: the vendor can report usage for an eSIM that is not installed yet.
  const canInstall = !!lpa && order.esim?.activationStatus === "RELEASED";

  const flagged = isUserActionableManualReview(order.flaggedForManualReview, order.manualReviewReason);

  // Display card: built from the linked ESimDocument when available.
  // Falls back to a minimal placeholder when the eSIM doc hasn't been provisioned yet
  const displayItem: Esim | null = order.esim ? esimDocToDisplayItem(order.esim) : null;

  // Same text colour as the rest of the card, so the expanded part reads the same.
  const labelColor = colors.cardForeground;

  const footer = (
    <View>
        <View style={styles.orderMeta}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
            {order.orderStatus ? (
              <View
                style={[styles.orderStatusBadge, { backgroundColor: statusColor + "22" }]}
              >
                <Text style={[styles.orderStatusText, { color: statusColor }]}>
                  {labelForStatus(order.orderStatus)}
                </Text>
              </View>
            ) : null}
            {flagged ? (
              <View
                style={[
                  styles.orderStatusBadge,
                  { backgroundColor: colors.goldenYellow + "22" },
                ]}
              >
                <Text
                  style={[styles.orderStatusText, { color: colors.goldenYellow }]}
                >
                  Under Review
                </Text>
              </View>
            ) : null}
            {order.paymentMethod === "DEVICE_WALLET" ? (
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
        </View>

      {isExpanded && (
        <View style={[styles.detailSection, { borderTopColor: colors.muted }]}>
          {order.esim ? (
            <>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: labelColor }]}>
                  Data Remaining
                </Text>
                <Text style={[styles.summaryValue, { color: colors.cardForeground }]}>
                  {remainingDataText}
                </Text>
              </View>
              {!usage?.isUnlimited && usage?.remaining != null && usage?.total != null ? (
                <View style={[styles.usageBarTrack, { backgroundColor: colors.muted }]}>
                  <View
                    style={[
                      styles.usageBarFill,
                      { width: `${usageFillPct}%`, backgroundColor: usageBarColor },
                    ]}
                  />
                </View>
              ) : null}
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: labelColor }]}>
                  Status
                </Text>
                <Text
                  style={[
                    styles.summaryValue,
                    { color: ESIM_STATUS_COLOR[order.esim.activationStatus] },
                  ]}
                >
                  {ESIM_STATUS_LABEL[order.esim.activationStatus]}
                </Text>
              </View>
            </>
          ) : null}
          {lpa && canInstall && Platform.OS === "android" ? (
            <CopyRow
              label="LPA String"
              value={lpa}
              displayValue="Install using this Code in SIM settings"
              valueColor={colors.cardForeground}
              variant="inline"
            />
          ) : null}

          {/* Same layout on every card: the main action filled on the left, Purchase Details outlined on the right. */}
          <View style={styles.actionRow}>
            {lpa && onInstall && canInstall ? (
              <TouchableOpacity
                onPress={() => onInstall(lpa)}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="download-outline" size={15} color="white" />
                <Text style={styles.installBtnText}>Install eSIM</Text>
              </TouchableOpacity>
            ) : isInstalled && esimWalletId ? (
              <TouchableOpacity
                onPress={openEsimWallet}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                accessibilityRole="button"
              >
                <Ionicons name="wallet-outline" size={15} color="white" />
                <Text style={styles.installBtnText}>eSIM Wallet</Text>
              </TouchableOpacity>
            ) : isInstalled ? (
              // esim.esimId (the onchain wallet address) is filled in only once the device
              // wallet is deployed, so it can stay null for a while after install.
              <View
                style={[styles.actionBtn, { backgroundColor: colors.primary, opacity: 0.6 }]}
                accessibilityLabel="eSIM wallet is being set up"
              >
                <ActivityIndicator size="small" color="white" />
                <Text style={styles.installBtnText}>eSIM Wallet</Text>
              </View>
            ) : null}
            <TouchableOpacity
              onPress={() => onShowDetails(lpa)}
              style={[styles.actionBtn, styles.secondaryBtn, { borderColor: colors.cardForeground }]}
            >
              <Ionicons name="receipt-outline" size={15} color={colors.cardForeground} />
              <Text style={[styles.detailsBtnText, { color: colors.cardForeground }]}>
                Purchase Details
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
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
      {displayItem && order.esim ? (
        <ESIMItem
          item={displayItem}
          showBuyButton={false}
          footer={footer}
          title={<EsimLabelEditor doc={order.esim} color={colors.cardForeground} />}
        />
      ) : (
        // Orders without a linked eSIM document get a plain card with the same footer.
        <View style={[styles.fallbackCard, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.cardForeground, fontWeight: "600" }}>
            {order.planId ?? "Order"}
          </Text>
          {footer}
        </View>
      )}
    </Pressable>
  );
};
