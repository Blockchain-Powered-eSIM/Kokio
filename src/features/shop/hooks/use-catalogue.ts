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

export function useCatalogue(params: GetCatalogueParams) {
  return useQuery(catalogueQuery(params));
}

export function useCatalogueByCountry(code: string) {
  return useCatalogue({ serviceRegionCode: code });
}

export function useCatalogueByRegion(code: string) {
  return useCatalogue({ serviceRegionCode: code });
}
