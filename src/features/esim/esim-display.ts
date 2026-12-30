import type { ESimDocument, ESimUsage, PlanHistoryEntry } from "@/lib/api/bff/esim";
import type { CataloguePlan } from "@/lib/api/bff/catalogue";
import type { Esim } from "@/components/ui/esim-item";

/** The user's label when set, otherwise the plan's region name. Used everywhere an eSIM is named. */
export function esimDisplayName(doc: ESimDocument): string {
  return doc.label?.trim() || esimDocToDisplayItem(doc).serviceRegionName || "eSIM";
}

/** When the newest plan on any eSIM was bought, first plan or top-up, in ms. Undefined when none has a date. */
export function lastPurchaseTime(esims: ESimDocument[]): number | undefined {
  const times = esims
    .flatMap((doc) => doc.planHistory ?? [])
    .map((entry) => Date.parse(entry.purchaseDate))
    .filter((time) => !Number.isNaN(time));
  return times.length ? Math.max(...times) : undefined;
}

/** The plan one order bought on this eSIM: its first plan or a top-up. */
export function planForOrder(doc: ESimDocument, orderId: string): PlanHistoryEntry | undefined {
  return doc.planHistory?.find((entry) => entry.orderId === orderId);
}

/**
 * Maps the server eSIM document to the minimal shape ESIMItem renders, using `plan` or the newest one.
 * serviceRegionCode is not on ESimDocument, the flag renders via serviceRegionFlag when available.
 * ESIMItem accepts an absent serviceRegionCode.
 */
export function esimDocToDisplayItem(doc: ESimDocument, plan?: PlanHistoryEntry): Esim {
  const entries: PlanHistoryEntry[] = doc.planHistory ?? [];
  return planToDisplayItem(plan ?? (entries[entries.length - 1] as PlanHistoryEntry | undefined));
}

function planToDisplayItem(shown: PlanHistoryEntry | undefined): Esim {
  return {
    catalogueId:        '',
    actualSellingPrice: 0,
    isUnlimited:        shown?.isUnlimited      ?? false,
    unlimitedTier:      shown?.unlimitedTier    ?? null,
    serviceRegionCode:  undefined,
    serviceRegionFlag:  shown?.serviceRegionFlag ?? null,
    serviceRegionName:  shown?.serviceRegionName ?? null,
    coverageType:       shown?.coverageType      ?? 'LOCAL',
    data:               shown?.data              ?? null,
    sms:                shown?.sms               ?? null,
    voice:              shown?.voice             ?? null,
    validity:           shown?.validity          ?? null,
    info:               null,
  };
}

/**
 * Details of a plan known only by its ID, for an order that never got an eSIM: from the same plan
 * on one of the user's eSIMs, or from the catalogue plans already loaded.
 */
export function displayItemForPlanId(
  planId: string,
  esims: ESimDocument[],
  catalogue: CataloguePlan[],
): Esim | undefined {
  const bought = esims.flatMap((doc) => doc.planHistory ?? []).find((entry) => entry.planId === planId);
  return bought ? planToDisplayItem(bought) : catalogue.find((plan) => plan.planId === planId);
}

/**
 * Plan details read back from a label like "Oman · 7 Days · 1GB", which is all that processing orders
 * saved by older versions of the app have. Only countries are looked up, so other labels give nothing.
 */
export function displayItemForLabel(
  label: string | undefined,
  countries: { name: string; flag?: string }[],
): Esim | undefined {
  const [name, ...details] = label?.split(' · ') ?? [];
  const country = countries.find((c) => c.name === name);
  if (!country) return undefined;
  const numberBefore = (unit: string) => {
    const text = details.find((part) => part.endsWith(unit));
    return text ? parseFloat(text) : null;
  };
  return {
    catalogueId:        '',
    actualSellingPrice: 0,
    isUnlimited:        details.includes('Unlimited'),
    serviceRegionFlag:  country.flag ?? null,
    serviceRegionName:  country.name,
    coverageType:       'LOCAL',
    data:               numberBefore('GB'),
    validity:           numberBefore(' Days'),
  };
}

export type UsageState = { usage: ESimUsage | undefined; isLoading: boolean; isError: boolean };

type RemainingData = {
  text: string;
  /** Whether the text is the live usage figure, so a usage bar belongs with it. */
  isLive: boolean;
  /** Whether nothing is left to use, so buying again makes sense. */
  hasEnded?: boolean;};

const DATA_EXHAUSTED: RemainingData = { text: "Data exhausted", isLive: false, hasEnded: true };
const EXPIRED: RemainingData        = { text: "Expired", isLive: false, hasEnded: true };
const NOT_STARTED: RemainingData    = { text: "Not started", isLive: false };
const TOPUP_WAITING: RemainingData  = { text: "Top-up queued", isLive: false };
const UNAVAILABLE: RemainingData    = { text: "Unavailable", isLive: false };

// A plan status that settles the text without needing live usage.
function settledByStatus(plans: PlanHistoryEntry[]): RemainingData | null {
  const statuses = plans.map((p) => p.bundleStatus);
  if (statuses.length === 0) return null;
  if (statuses.every((s) => s === 'EXPIRED')) return EXPIRED;
  if (statuses.every((s) => s === 'EXPIRED' || s === 'FINISHED')) return DATA_EXHAUSTED;
  return null;
}

/** Whether the eSIM is known to have nothing left to use: it is dead, or its data ended with no top-up queued. */
export function hasNothingLeft(doc: ESimDocument, remaining: RemainingData): boolean {
  return doc.activationStatus === 'UNAVAILABLE' || doc.activationStatus === 'DEACTIVATED' || !!remaining.hasEnded;
}

function sortNewestFirst(esims: ESimDocument[]): ESimDocument[] {
  return [...esims].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

/** Whether the server is still setting up the eSIM's wallet: it has no address yet and can still get one. */
export function isEsimWalletPending(doc: ESimDocument): boolean {
  return !doc.esimId && (doc.activationStatus === 'RELEASED' || doc.activationStatus === 'INSTALLED');
}

/** The eSIMs with a wallet, or one being set up, newest first. */
export function selectEsimWallets(esims: ESimDocument[]): ESimDocument[] {
  return sortNewestFirst(esims).filter((doc) => !!doc.esimId || isEsimWalletPending(doc));
}

const MAX_ENDED_ON_HOME = 2;

/**
 * The eSIMs Home shows, newest first: every one that can still be used, then the last few whose
 * data ended, so they can be bought again. The vendor retires used eSIMs, so those can be dead.
 */
export function selectHomeEsims(
  esims: ESimDocument[],
  remainingFor: (doc: ESimDocument) => RemainingData,
): ESimDocument[] {
  const newestFirst = sortNewestFirst(esims);
  const ended = newestFirst.filter((doc) => remainingFor(doc).hasEnded);
  const usable = newestFirst.filter(
    (doc) => (doc.activationStatus === 'RELEASED' || doc.activationStatus === 'INSTALLED') && !ended.includes(doc),
  );
  return [...usable, ...ended.slice(0, MAX_ENDED_ON_HOME)];
}

/**
 * Data left on an eSIM, or on one of its plans when `plan` is given.
 * Live usage covers the whole eSIM and only its active plans, so plan statuses fill in the rest.
 */
export function remainingData(
  doc: ESimDocument,
  { usage, isLoading, isError }: UsageState,
  plan?: PlanHistoryEntry,
): RemainingData {
  const history = doc.planHistory ?? [];
  const plans = plan ? [plan] : history;

  const settled = settledByStatus(plans);
  if (settled) return settled;
  // Another plan is being used, so the live figure is not this plan's.
  if (plan?.bundleStatus === 'QUEUED' && history.some((p) => p.bundleStatus === 'ACTIVE')) {
    return plan === history[0] ? NOT_STARTED : TOPUP_WAITING;
  }

  if (isLoading) return { text: "Loading…", isLive: false };
  if (isError || usage?.usageError) return UNAVAILABLE;
  if (usage?.isUnlimited) return { text: "Unlimited", isLive: true };
  if (usage?.remaining === 0) return DATA_EXHAUSTED;
  if (usage?.remaining != null) return { text: `${usage.remaining.toFixed(2)} GB`, isLive: true };

  const queued = plans.find((p) => p.bundleStatus === 'QUEUED');
  // The first entry is the original purchase; any later one is a top-up.
  if (queued) return queued === history[0] ? NOT_STARTED : TOPUP_WAITING;
  // Statuses sync later than usage: a plan still marked active with no usage has just ended.
  if (usage && usage.expiresAt == null && plans.some((p) => p.bundleStatus === 'ACTIVE')) return DATA_EXHAUSTED;
  return UNAVAILABLE;
}
