/** Shown in place of a value that is missing or still loading. */
export const NO_VALUE = "-";

/** Capitalises the first letter only, e.g. "completed" -> "Completed". */
export function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Formats an amount in US cents as dollars, e.g. 1250 -> "$12.50". */
export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
