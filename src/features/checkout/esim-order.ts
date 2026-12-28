import type { Esim } from "@/components/ui/esim-item";
import type { CreateOrderRequest } from "@/lib/api/bff/order";
import { unlimitedLabel } from "@/lib/format";

type EsimOrderPayloadParams = {
  eSimItem: Esim;
  appliedCode?: string;
  useStoreCredit: boolean;
  applyAsTopup: boolean;
  compatibleTopUpEsimRef: string | undefined;
};

type OrderPayload = CreateOrderRequest;

export function formatPlanLabel(plan?: Esim | null): string | undefined {
  if (!plan?.serviceRegionName) return undefined;
  const parts = [plan.serviceRegionName];
  if (plan.validity) parts.push(`${plan.validity} Days`);
  if (plan.isUnlimited) parts.push(unlimitedLabel(plan.unlimitedTier));
  else if (plan.data) parts.push(`${plan.data}GB`);
  return parts.join(' · ');
}

export const getEsimOrderPayload = ({
  eSimItem,
  appliedCode,
  useStoreCredit,
  applyAsTopup,
  compatibleTopUpEsimRef,
}: EsimOrderPayloadParams): OrderPayload => ({
  catalogueId: eSimItem.catalogueId,
  isNewESim: true,
  coupon: appliedCode || undefined,
  useStoreCredit,
  paymentMethod: "CRYPTO",
  ...(applyAsTopup && compatibleTopUpEsimRef
    ? { isNewESim: false, eSimRef: compatibleTopUpEsimRef }
    : {}),
});
