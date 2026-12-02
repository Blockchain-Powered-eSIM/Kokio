import React from "react";
import { useRouter } from "expo-router";
import { Platform } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useTheme } from "@/providers/theme-context";
import { openContactSupport } from "@/lib/navigation";
import { useEsimUsage } from "@/features/esim/hooks/use-esim-usage";
import type { ESimDocument } from "@/lib/api/bff/esim";
import type { Esim } from "@/components/ui/esim-item";
import { CopyRow } from "@/components/ui/detail-rows";
import EsimLabelEditor from "@/features/esim/components/esim-label-editor";
import { UsageBar } from "@/features/esim/components/usage-bar";
import { buildLpa } from "@/features/esim/esim-install";
import { confirmUser } from "@/lib/auth/confirm-user";
import type { PurchasedPlan } from "@/features/esim/hooks/use-buy-again";
import {
  esimDisplayName, esimDocToDisplayItem, hasNothingLeft, planForOrder, remainingData,
} from "@/features/esim/esim-display";
import { colorForStatus, isTopupOrder, isUserActionableManualReview, labelForStatus } from "../order-status";
import { createStyles } from "../orders-styles";
import type { EnrichedOrder } from "../enriched-order";
import { OrderAction, OrderBadge, OrderCardShell, OrderSummaryRow } from "./order-card-parts";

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
  order: EnrichedOrder;
  onInstall?: (lpa: string) => void;
  isExpanded: boolean;
  onToggle: () => void;
  onShowDetails: (lpa: string | null) => void;
  onBuyAgain: (plan: PurchasedPlan | undefined) => void;
  isBuyAgainLoading: boolean;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { isDark } = useTheme();
  const router = useRouter();

  // Golden yellow is unreadable on the yellow card of dark mode.
  const reviewColor = isDark ? colors.cardForeground : colors.goldenYellow;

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

  const lpa = order.esim ? buildLpa(order.esim) : null;

  // Based on status, not usage: the vendor can report usage for an eSIM that is not installed yet.
  const canInstall = !!lpa && order.esim?.activationStatus === "RELEASED";

  // An order under review can still have delivered its plan, which the user must be able to install.
  const showInstall = canInstall && showEsimState;

  // A failed order has no plan of its own on the eSIM, so it falls back to the eSIM's newest.
  const boughtPlan = plan ?? order.esim?.planHistory.at(-1);
  const showBuyAgain =
    !flagged && !!boughtPlan && !!order.esim && !!remaining && hasNothingLeft(order.esim, remaining);

  // Built from the linked ESimDocument when available, otherwise from what the app knows
  // of the ordered plan.
  const displayItem: Esim | undefined = order.esim ? esimDocToDisplayItem(order.esim, plan) : order.orderedPlan;

  const badges = (
    <>
      {order.orderStatus ? (
        <OrderBadge label={labelForStatus(order.orderStatus)} color={colorForStatus(order.orderStatus)} />
      ) : null}
      {isTopupOrder(order) ? <OrderBadge label="Top-up" color={colors.topup} /> : null}
      {flagged ? <OrderBadge label="Under Review" color={reviewColor} /> : null}
    </>
  );

  const details = (
    <>
      {order.esim && remaining && showEsimState ? (
        <>
          <OrderSummaryRow label="Data Remaining" value={remaining.text} />
          {remaining.isLive ? <UsageBar usage={usage} style={styles.usageBar} /> : null}
          <OrderSummaryRow
            label="Status"
            value={flagged ? "Under Review" : ESIM_STATUS_LABEL[order.esim.activationStatus]}
            valueColor={flagged ? reviewColor : ESIM_STATUS_COLOR[order.esim.activationStatus]}
          />
        </>
      ) : null}
      {lpa && showInstall && Platform.OS === "android" ? (
        <CopyRow
          label="LPA String"
          value={lpa}
          displayValue="Install using this Code in SIM settings"
          valueColor={colors.cardForeground}
          variant="inline"
          confirm={confirmUser}
        />
      ) : null}
    </>
  );

  // Two buttons on every card: the main action on the left, Purchase Details on the right.
  // Contact Support is the main action when there is no other.
  const mainAction =
    lpa && onInstall && showInstall ? (
      <OrderAction label="Install eSIM" icon="download-outline" onPress={() => onInstall(lpa)} />
    ) : showBuyAgain ? (
      <OrderAction
        label="Buy again"
        icon="cart-outline"
        onPress={() => onBuyAgain(boughtPlan)}
        busy={isBuyAgainLoading}
      />
    ) : !flagged && esimWalletId ? (
      <OrderAction label="eSIM Wallet" icon="wallet-outline" onPress={openEsimWallet} />
    ) : !flagged && isInstalled ? (
      // esim.esimId (the onchain wallet address) is filled in only once the device
      // wallet is deployed, so it can stay null for a while after install.
      <OrderAction
        label="eSIM Wallet"
        icon="wallet-outline"
        busy
        dimmed
        accessibilityLabel="eSIM wallet is being set up"
      />
    ) : (
      <OrderAction label="Contact Support" icon="headset-outline" onPress={openContactSupport} />
    );

  return (
    <OrderCardShell
      item={displayItem}
      title={order.esim ? <EsimLabelEditor doc={order.esim} color={colors.cardForeground} /> : undefined}
      fallbackTitle="eSIM order"
      badges={badges}
      paidWithWallet={order.paymentMethod === "DEVICE_WALLET"}
      isExpanded={isExpanded}
      onToggle={onToggle}
      details={details}
      actions={
        <>
          {mainAction}
          <OrderAction
            label="Purchase Details"
            icon="receipt-outline"
            variant="secondary"
            onPress={() => onShowDetails(lpa)}
          />
        </>
      }
    />
  );
};
