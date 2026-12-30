/** Shown in place of a value that is missing or still loading. */
export const NO_VALUE = "-";

/** Capitalises the first letter only, e.g. "completed" -> "Completed". */
export function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Names unlimited data by its tier, e.g. "Unlimited Premium", or "Unlimited" when the tier is unknown. */
export function unlimitedLabel(tier?: string | null): string {
  return tier ? `Unlimited ${capitalizeFirst(tier.toLowerCase())}` : "Unlimited";
}

/** Formats an amount in US cents as dollars, e.g. 1250 -> "$12.50". */
export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
