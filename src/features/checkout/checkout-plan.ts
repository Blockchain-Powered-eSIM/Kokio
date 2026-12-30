import type { Esim } from "@/components/ui/esim-item";

let last: { raw: string; plan: Esim | null } | undefined;

/**
 * Reads the plan passed to checkout as the `item` route param (a JSON string).
 * The screen and its header both call this; the last result is kept so the string is parsed once.
 */
export function parseCheckoutPlan(raw: unknown): Esim | null {
  if (typeof raw !== "string") return (raw as Esim | undefined) ?? null;
  if (last?.raw !== raw) {
    let plan: Esim | null = null;
    try {
      plan = JSON.parse(raw) as Esim;
    } catch {}
    last = { raw, plan };
  }
  return last.plan;
}

const BASIC_INFO =
  "1GB of data at unthrottled 5G (where available) speeds per 24 hours and thereafter unlimited data at 512kbs. The 24h period is calculated from the point the bundle is first used.";
const PREMIUM_INFO = /^Full speed up to (\d+) GB\/day, then slower speeds\. Resets every 24 hours\.$/;

/**
 * Splits a plan's info text into its speeds and a short note about the daily reset.
 * Text we don't recognise is returned whole as the note, so a changed limit is never shown wrong.
 */
export function planSpeedInfo(plan: Pick<Esim, "info" | "countryWiseNetworkCoverages">): {
  speed?: string;
  note?: string;
} {
  const info = plan.info?.trim();
  if (!info) return {};

  const has5G = plan.countryWiseNetworkCoverages?.some((country) =>
    country.networks?.some((network) => network.types?.includes("5G")),
  );
  const suffix = has5G ? " 5G where available." : "";

  if (info === BASIC_INFO) {
    return {
      speed: `1 GB/day at full speed, then unlimited at 512 kbps.${suffix}`,
      note: "The daily limit resets every 24 hours from first use.",
    };
  }
  const premiumGb = PREMIUM_INFO.exec(info)?.[1];
  if (premiumGb) {
    return {
      speed: `${premiumGb} GB/day at full speed, then unlimited at slower speeds.${suffix}`,
      note: "The daily limit resets every 24 hours.",
    };
  }
  return { note: info };
}
