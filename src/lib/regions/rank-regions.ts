import { COUNTRY_TO_REGIONS } from "@/lib/constants/shop";

export const MAX_NAMED_REGIONS = 2;

/**
 * Every region a Custom Regional plan's countries fall in, most countries
 * first. Used to pick the plan image; the plan's label comes from the BFF's
 * serviceRegionName.
 */
export function rankRegionsForCountries(countryCodes: string[]): string[] {
  const countsByRegion = new Map<string, number>();
  for (const code of new Set(countryCodes.map((c) => c.toUpperCase()))) {
    for (const region of COUNTRY_TO_REGIONS[code] ?? []) {
      countsByRegion.set(region, (countsByRegion.get(region) ?? 0) + 1);
    }
  }
  return [...countsByRegion.entries()]
    .sort(([, countA], [, countB]) => countB - countA)
    .map(([region]) => region);
}
