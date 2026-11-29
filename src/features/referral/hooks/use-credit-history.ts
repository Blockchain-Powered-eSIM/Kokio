import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getCredit, type CreditHistoryResponse } from '@/lib/api/bff/account';
import { useIsAppActive } from '@/hooks/use-is-app-active';
import { useAuthRelay } from '@/hooks/use-auth-relayer';
import { CREDIT_BALANCE_KEY, CREDIT_HISTORY_KEY } from '@/lib/query-keys';

const BALANCE_PAGE_SIZE = 1;
const HISTORY_PAGE_SIZE = 25;
// Credit changes only through the user's own actions, so it is refetched on those
// (login, opening checkout, after a payment or a released hold), not on a timer.
const STALE_TIME        = Infinity;
const GC_TIME           = 5 * 60_000;

export function heldCreditCents(
  r: Pick<CreditHistoryResponse, 'balanceCents' | 'availableCents'>,
): number {
  return Math.max(0, r.balanceCents - r.availableCents);
}

/** `fresh` refetches on every mount; checkout uses it so the price never runs on an old balance. */
export function useCreditBalance({ fresh = false }: { fresh?: boolean } = {}) {
  const isActive = useIsAppActive();
  const { state: authState } = useAuthRelay();

  return useQuery<CreditHistoryResponse>({
    queryKey:       [CREDIT_BALANCE_KEY],
    queryFn:        () => getCredit({ page: 1, pageSize: BALANCE_PAGE_SIZE }),
    staleTime:      STALE_TIME,
    gcTime:         GC_TIME,
    enabled:        isActive && authState.authenticated,
    refetchOnMount: fresh ? 'always' : true,
    retry:          1,
  });
}

export function useCreditHistory() {
  const isActive = useIsAppActive();
  const { state: authState } = useAuthRelay();

  return useInfiniteQuery<CreditHistoryResponse, Error, CreditHistoryResponse[], string[], number>({
    queryKey:         [CREDIT_HISTORY_KEY],
    queryFn:          ({ pageParam }) => getCredit({ page: pageParam, pageSize: HISTORY_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    select:           (data) => data.pages,
    staleTime:        STALE_TIME,
    gcTime:           GC_TIME,
    enabled:          isActive && authState.authenticated,
    refetchOnMount:   true,
    retry:            1,
  });
}
