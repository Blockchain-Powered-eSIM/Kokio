import { queryOptions, useQuery } from '@tanstack/react-query';
import { getAllCatalogue } from '@/lib/api/bff/catalogue';
import type { GetCatalogueParams, CatalogueResponse } from '@/lib/api/bff/catalogue';
import { CATALOGUE_KEY } from '@/lib/query-keys';

const STALE_TIME = 5  * 60 * 1000;
const GC_TIME    = 10 * 60 * 1000;

/** Shared by the shop screens and one-off lookups, so both read the same cache. */
export function catalogueQuery(params: GetCatalogueParams) {
  const { serviceRegionCode, ...filters } = params;
  return queryOptions<CatalogueResponse>({
    queryKey: [CATALOGUE_KEY, 'region', serviceRegionCode, filters],
    queryFn:  () => getAllCatalogue(params),
    staleTime: STALE_TIME,
    gcTime:    GC_TIME,
  });
}

/** Filters search every plan, BACKUP ones included. The unfiltered list has only the ACTIVE ones. */
export function shopCatalogueQuery(code: string, filtersActive: boolean) {
  return catalogueQuery({ serviceRegionCode: code, ...(filtersActive && { includeBackup: true }) });
}

export function useCatalogue(code: string, filtersActive: boolean) {
  const { data, isLoading, isPlaceholderData, error, refetch } = useQuery({
    ...shopCatalogueQuery(code, filtersActive),
    // Keeps the tabs and network chips in place while a filter loads the rest of the same place's plans.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[2] === code ? previous : undefined),
  });
  return { data, isLoading: isLoading || isPlaceholderData, error, refetch };
}
