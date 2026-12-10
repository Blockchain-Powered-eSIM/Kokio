import { useCallback } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { getOrderList, type OrderListItem, type OrderListResponse } from '@/lib/api/bff/order';
import { useIsAppActive } from '@/hooks/use-is-app-active';
import { useAuthRelay } from '@/hooks/use-auth-relayer';
import { DEVICE_ORDERS_KEY } from '@/lib/query-keys';
const STALE_TIME = 60_000;          // 1 minute
const GC_TIME    = 5 * 60_000;     // 5 minutes
const PAGE_SIZE  = 25;
const EMPTY: OrderListItem[] = [];

export interface UseOrdersResult {
  orders:        OrderListItem[];
  isLoading:     boolean;
  isError:       boolean;
  refetch:       () => void;
  hasMore:       boolean;
  isLoadingMore: boolean;
  loadMore:      () => void;
}

/**
 * Returns terminal orders for the authenticated device, most-recent-first,
 * one page of 25 at a time. Persisted to AsyncStorage via the
 * PersistQueryClientProvider in providers/index.tsx.
 */
export function useOrders(): UseOrdersResult {
  const isActive        = useIsAppActive();
  const { state: authState } = useAuthRelay();

  // 'pages' keeps this apart from the single-page shape older installs persisted.
  const query = useInfiniteQuery<OrderListResponse, Error, OrderListItem[], string[], number>({
    queryKey:          [DEVICE_ORDERS_KEY, 'pages'],
    queryFn:           ({ pageParam }) => getOrderList(pageParam, PAGE_SIZE),
    initialPageParam:  1,
    getNextPageParam:  (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    select:            (data) => data.pages.flatMap((p) => p.orders),
    staleTime:         STALE_TIME,
    gcTime:            GC_TIME,
    enabled:           isActive && authState.authenticated,
    refetchOnMount:    true,
    refetchInterval:   false,
    retry:             1,
  });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return {
    orders:        query.data ?? EMPTY,
    isLoading:     query.isLoading,
    isError:       query.isError,
    refetch:       query.refetch,
    hasMore:       hasNextPage,
    isLoadingMore: isFetchingNextPage,
    loadMore,
  };
}
