import { useCallback, useRef, useState } from "react";
import { PULL_REFRESH_COOLDOWN_MS } from "@/lib/constants/app";

/**
 * Pull-to-refresh state for a RefreshControl. Pulls within the cooldown are ignored,
 * so repeated pulls cannot hit the BFF request limit.
 */
export function useCooldownRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const lastRefreshRef = useRef(0);

  const onRefresh = useCallback(async () => {
    if (Date.now() - lastRefreshRef.current < PULL_REFRESH_COOLDOWN_MS) return;
    lastRefreshRef.current = Date.now();
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  return { refreshing, onRefresh };
}
