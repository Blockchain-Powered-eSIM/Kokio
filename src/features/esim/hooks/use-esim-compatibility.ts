import { useQuery, type UseQueryOptions } from '@tanstack/react-query';
import { checkEsimCompatibility } from '@/lib/api/bff/esim';
import type { CompatibilityResponse, CompatibilityResult, CheckCompatibilityParams } from '@/lib/api/bff/esim';
import { ESIM_COMPATIBILITY_KEY } from '@/lib/query-keys';

export type UseEsimCompatibilityParams = {
  planId?: string;
  eSimRef?: string;
};

const COMPATIBILITY_STALE_TIME = 5 * 60_000;

type ExtraOptions = Omit<
  UseQueryOptions<CompatibilityResponse>,
  'queryKey' | 'queryFn'
>;

// Pulled out as a pure function so the compatible/checkError partitioning
// can be unit-tested without standing up react-query.
export function partitionCompatibilityResults(results: CompatibilityResult[] = []) {
  return {
    compatibleEsims: results.filter(r => r.compatible),
    checkErrors:     results.filter(r => r.checkError),
  };
}

export function useEsimCompatibility(
  params: UseEsimCompatibilityParams,
  options?: ExtraOptions,
) {
  const query = useQuery<CompatibilityResponse>({
    queryKey: [ESIM_COMPATIBILITY_KEY, params.planId, params.eSimRef],
    queryFn:  () => checkEsimCompatibility({ planId: params.planId } as CheckCompatibilityParams, params.eSimRef),
    enabled:  (options?.enabled ?? true) && !!params.planId,
    // The answer changes only when the user's eSIMs do, and a purchase clears it.
    // A failed check is not an answer, so reopening the screen asks again.
    staleTime: ({ state }) =>
      partitionCompatibilityResults(state.data?.results).checkErrors.length > 0 ? 0 : COMPATIBILITY_STALE_TIME,
    refetchOnMount: true,
    ...options,
  });

  const { compatibleEsims } = partitionCompatibilityResults(query.data?.results);

  return { ...query, compatibleEsims };
}
