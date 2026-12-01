import React from "react";
import type { Esim } from "@/components/ui/esim-item";
import { CopyRow } from "@/components/ui/detail-rows";
import { useColors } from "@/hooks/use-colors";
import { openContactSupport } from "@/lib/navigation";
import { labelForPaymentMethod } from "../order-status";
import type { PendingOrderRecord } from "../hooks/use-pending-orders";
import { OrderAction, OrderBadge, OrderCardShell, OrderSummaryRow } from "./order-card-parts";

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export const PendingOrderCard = ({
  record,
  plan,
  isExpanded,
  onToggle,
  onDismiss,
}: {
  record: PendingOrderRecord;
  plan: Esim | undefined;
  isExpanded: boolean;
  onToggle: () => void;
  onDismiss: () => void;
}) => {
  const colors = useColors();

  return (
    <OrderCardShell
      item={plan}
      fallbackTitle={record.planLabel ?? "eSIM order"}
      badges={
        <>
          <OrderBadge label="Processing" color={colors.warning} />
          {record.isTopup ? <OrderBadge label="Top-up" color={colors.topup} /> : null}
        </>
      }
      paidWithWallet={record.paymentMethod === "DEVICE_WALLET"}
      isExpanded={isExpanded}
      onToggle={onToggle}
      details={
        <>
          <OrderSummaryRow
            label="Payment"
            value={`${labelForPaymentMethod(record.paymentMethod)} · ${timeAgo(record.createdAt)}`}
          />
          {/* Support needs it, and a processing order has no Purchase Details to find it in. */}
          <CopyRow
            label="Reference"
            value={record.correlationId}
            valueColor={colors.cardForeground}
            variant="inline"
          />
        </>
      }
      actions={
        <>
          <OrderAction label="Contact Support" icon="headset-outline" onPress={openContactSupport} />
          <OrderAction label="Dismiss" icon="close-outline" variant="secondary" onPress={onDismiss} />
        </>
      }
    />
  );
};
