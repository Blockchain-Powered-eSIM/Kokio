import type { ESimDocument } from "@/lib/api/bff/esim";
import type { OrderListItem } from "@/lib/api/bff/order";
import type { Esim } from "@/components/ui/esim-item";

/** An order joined with what the app knows about its eSIM or plan. */
export type EnrichedOrder = OrderListItem & {
  esim?: ESimDocument;
  /** Plan details for an order without an eSIM, when the app knows them. */
  orderedPlan?: Esim;
};
