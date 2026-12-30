import { useQueries } from "@tanstack/react-query";

import { rankPlansForCountries, regionsForCountries, type PlanMatch, type SourcedPlan } from "../plan-coverage";
import { shopCatalogueQuery } from "./use-catalogue";

// Special and Global plans can span any countries, so they are always searched;
// region plans are fetched only for regions the selected countries belong to.
export function useMultiCountryPlans(selected: string[], filtersActive: boolean) {
  const regionCodes = regionsForCountries(selected);
  const serviceRegionCodes = selected.length
    ? ["CUSTOM_REGIONAL", "GLOBAL", ...regionCodes]
    : [];

  const queries = useQueries({
    queries: serviceRegionCodes.map((code) => shopCatalogueQuery(code, filtersActive)),
  });

  const sources: SourcedPlan[] = queries.flatMap((query, index) =>
    (query.data?.plans ?? []).map((plan) => ({ plan, regionCode: serviceRegionCodes[index] })),
  );

  const matches: PlanMatch[] = rankPlansForCountries(sources, selected);

  return {
    matches,
    isLoading: queries.some((query) => query.isLoading),
    isError: queries.length > 0 && queries.every((query) => query.isError),
    refetch: () => queries.forEach((query) => query.refetch()),
  };
}
