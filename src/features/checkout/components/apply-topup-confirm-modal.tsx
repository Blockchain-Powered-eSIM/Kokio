import React from "react";
import { ConfirmModal } from "@/components/ui/confirm-modal";

interface ApplyTopupConfirmModalProps {
  visible: boolean;
  /** Display name of the existing eSIM this plan would be applied to. */
  esimLabel: string;
  onConfirm: () => void;
  onBuyNew: () => void;
  /** Back, or a tap outside the popup: closes it without paying for anything. */
  onCancel: () => void;
}

export function ApplyTopupConfirmModal({ visible, esimLabel, onConfirm, onBuyNew, onCancel }: ApplyTopupConfirmModalProps) {
  return (
    <ConfirmModal
      visible={visible}
      title="Apply as Top Up"
      body={`Confirm to apply this plan as a top up on ${esimLabel}.`}
      secondaryLabel="New eSIM"
      primaryLabel="Confirm"
      onSecondary={onBuyNew}
      onPrimary={onConfirm}
      onRequestClose={onCancel}
    />
  );
}

export default ApplyTopupConfirmModal;
