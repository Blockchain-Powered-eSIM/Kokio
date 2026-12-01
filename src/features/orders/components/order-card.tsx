import React from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, Platform, Pressable, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { openContactSupport } from "@/lib/navigation";
import { useEsimUsage } from "@/features/esim/hooks/use-esim-usage";
import type { ESimDocument } from "@/lib/api/bff/esim";
import ESIMItem from "@/components/ui/esim-item";
import type { Esim } from "@/components/ui/esim-item";
import { CopyRow } from "@/components/ui/detail-rows";
import EsimLabelEditor from "@/features/esim/components/esim-label-editor";
import type { PurchasedPlan } from "@/features/esim/hooks/use-buy-again";
import {
  esimDisplayName, esimDocToDisplayItem, hasNothingLeft, planForOrder, remainingData,
} from "@/features/esim/esim-display";
import { colorForStatus, isTopupOrder, isUserActionableManualReview, labelForStatus } from "../order-status";
import { createStyles } from "../orders-styles";
import type { EnrichedOrder } from "./purchase-details-sheet";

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
  onBuyAgain,
  isBuyAgainLoading,
}: {
  onBuyAgain: (plan: PurchasedPlan | undefined) => void;
  isBuyAgainLoading: boolean;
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

  const flagged = isUserActionableManualReview(order.flaggedForManualReview, order.manualReviewReason);
  const plan = order.esim ? planForOrder(order.esim, order.orderId) : undefined;
  // A top-up under review that was not delivered still links to the eSIM, whose data and
  // status are not this order's.
  const showEsimState = !!order.esim && (!flagged || !!plan);

  const canHaveUsage =
    order.esim?.activationStatus === "RELEASED" || order.esim?.activationStatus === "INSTALLED";
  const { usage, isLoading: usageLoading, isError: usageIsError } =
    useEsimUsage(isExpanded && showEsimState && canHaveUsage ? order.eSimRef : undefined);

  const remaining = order.esim
    ? remainingData(order.esim, { usage, isLoading: usageLoading, isError: usageIsError }, plan)
    : null;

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

  // An order under review can still have delivered its plan, which the user must be able to install.
  const showInstall = canInstall && showEsimState;

  // A failed order has no plan of its own on the eSIM, so it falls back to the eSIM's newest.
  const boughtPlan = plan ?? order.esim?.planHistory.at(-1);
  const showBuyAgain =
    !flagged && !!boughtPlan && !!order.esim && !!remaining && hasNothingLeft(order.esim, remaining);

  // Display card: built from the linked ESimDocument when available, otherwise from what
  // the app knows of the ordered plan.
  const displayItem: Esim | undefined = order.esim ? esimDocToDisplayItem(order.esim, plan) : order.orderedPlan;

  // Same text colour as the rest of the card, so the expanded part reads the same.
  const labelColor = colors.cardForeground;

  const footer = (
    <View>
      <View style={styles.orderMeta}>
        {order.orderStatus ? (
          <View style={[styles.orderStatusBadge, { backgroundColor: statusColor + "22" }]}>
            <Text style={[styles.orderStatusText, { color: statusColor }]}>
              {labelForStatus(order.orderStatus)}
            </Text>
          </View>
        ) : null}
        {isTopupOrder(order) ? (
          <View style={[styles.orderStatusBadge, { backgroundColor: colors.info + "22" }]}>
            <Text style={[styles.orderStatusText, { color: colors.info }]}>Top-up</Text>
          </View>
        ) : null}
        {flagged ? (
          <View style={[styles.orderStatusBadge, { backgroundColor: colors.goldenYellow + "22" }]}>
            <Text style={[styles.orderStatusText, { color: colors.goldenYellow }]}>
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

      {isExpanded && (
        <View style={[styles.detailSection, { borderTopColor: colors.muted }]}>
          {order.esim && showEsimState ? (
            <>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: labelColor }]}>
                  Data Remaining
                </Text>
                <Text style={[styles.summaryValue, { color: colors.cardForeground }]}>
                  {remaining?.text}
                </Text>
              </View>
              {remaining?.isLive && !usage?.isUnlimited && usage?.remaining != null && usage?.total != null ? (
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
                    { color: flagged ? colors.goldenYellow : ESIM_STATUS_COLOR[order.esim.activationStatus] },
                  ]}
                >
                  {flagged ? "Under Review" : ESIM_STATUS_LABEL[order.esim.activationStatus]}
                </Text>
              </View>
            </>
          ) : null}
          {lpa && showInstall && Platform.OS === "android" ? (
            <CopyRow
              label="LPA String"
              value={lpa}
              displayValue="Install using this Code in SIM settings"
              valueColor={colors.cardForeground}
              variant="inline"
            />
          ) : null}

          {/* Two buttons on every card: the main action filled on the left, Purchase Details outlined on
              the right. Contact Support is the main action when there is no other. */}
          <View style={styles.actionRow}>
            {lpa && onInstall && showInstall ? (
              <TouchableOpacity
                onPress={() => onInstall(lpa)}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="download-outline" size={15} color="white" />
                <Text style={styles.installBtnText}>Install eSIM</Text>
              </TouchableOpacity>
            ) : showBuyAgain ? (
              <TouchableOpacity
                onPress={() => onBuyAgain(boughtPlan)}
                disabled={isBuyAgainLoading}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                accessibilityRole="button"
                accessibilityState={{ busy: isBuyAgainLoading }}
              >
                {isBuyAgainLoading ? (
                  <ActivityIndicator size={15} color="white" />
                ) : (
                  <Ionicons name="cart-outline" size={15} color="white" />
                )}
                <Text style={styles.installBtnText}>Buy again</Text>
              </TouchableOpacity>
            ) : !flagged && esimWalletId ? (
              <TouchableOpacity
                onPress={openEsimWallet}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                accessibilityRole="button"
              >
                <Ionicons name="wallet-outline" size={15} color="white" />
                <Text style={styles.installBtnText}>eSIM Wallet</Text>
              </TouchableOpacity>
            ) : !flagged && isInstalled ? (
              // esim.esimId (the onchain wallet address) is filled in only once the device
              // wallet is deployed, so it can stay null for a while after install.
              <View
                style={[styles.actionBtn, { backgroundColor: colors.primary, opacity: 0.6 }]}
                accessibilityLabel="eSIM wallet is being set up"
              >
                <ActivityIndicator size="small" color="white" />
                <Text style={styles.installBtnText}>eSIM Wallet</Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={openContactSupport}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                accessibilityRole="button"
              >
                <Ionicons name="headset-outline" size={15} color="white" />
                <Text style={styles.installBtnText}>Contact Support</Text>
              </TouchableOpacity>
            )}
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
      {displayItem ? (
        <ESIMItem
          item={displayItem}
          showBuyButton={false}
          footer={footer}
          title={order.esim ? <EsimLabelEditor doc={order.esim} color={colors.cardForeground} /> : undefined}
        />
      ) : (
        // Nothing is known about the plan, so a plain card with the same footer.
        <View style={[styles.fallbackCard, { backgroundColor: colors.card }]}>
          <Text style={styles.fallbackTitle}>eSIM order</Text>
          {footer}
        </View>
      )}
    </Pressable>
  );
};
