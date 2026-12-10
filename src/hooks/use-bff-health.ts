import { useQuery } from '@tanstack/react-query';
import { checkBffHealth, type BffHealth } from '@/lib/api/bff/health';
import { useIsAppActive } from '@/hooks/use-is-app-active';
import { BFF_HEALTH_KEY } from '@/lib/query-keys';

export function useBffHealth() {
  const isActive = useIsAppActive();

  const query = useQuery<BffHealth>({
    queryKey:             [BFF_HEALTH_KEY],
    queryFn:              checkBffHealth,
    refetchInterval:      5 * 60 * 1_000,
    refetchOnMount:       true,
    refetchOnWindowFocus: true,
    enabled:              isActive,
  });

  // Optimistic: assume healthy until the first check resolves
  return {
    isHealthy:      query.data?.healthy ?? true,
    isChecking:     query.isLoading,
    clientVersions: query.data?.clientVersions,
  };
}
