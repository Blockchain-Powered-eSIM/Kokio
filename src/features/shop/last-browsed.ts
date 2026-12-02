// The last plan or plan list the user looked at without buying, for Continue buying on Home.
// One item, replaced by whatever is browsed next. Kept on logout on purpose.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CataloguePlan } from '@/lib/api/bff/catalogue';
import { LAST_BROWSED_KEY } from '@/lib/storage/keys';
import { logger } from '@/lib/logger';

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

type BrowsedPlans = {
  kind: 'plans';
  /** Country code for LOCAL, otherwise the region's, custom region's or global code. */
  code: string;
  name: string;
  coverageType: CataloguePlan['coverageType'];
  /** Cheapest plan's price in dollars when the list was seen. Checkout always shows the live price. */
  fromPrice: number;
  planCount: number;
};

type NewLastBrowsed = { kind: 'plan'; plan: CataloguePlan } | BrowsedPlans;

export type LastBrowsed = NewLastBrowsed & { savedAt: number };

export async function saveLastBrowsed(item: NewLastBrowsed): Promise<void> {
  try {
    await AsyncStorage.setItem(LAST_BROWSED_KEY, JSON.stringify({ ...item, savedAt: Date.now() }));
  } catch (error) {
    logger.warn('LAST_BROWSED_SAVE_FAILED', { error });
  }
}

/** Null when nothing was saved, it is older than 7 days, or it cannot be read. */
export async function readLastBrowsed(now = Date.now()): Promise<LastBrowsed | null> {
  try {
    const raw = await AsyncStorage.getItem(LAST_BROWSED_KEY);
    type Saved = Partial<Omit<BrowsedPlans, 'kind'>> & { kind?: string; plan?: CataloguePlan; savedAt?: number };
    const item = raw ? (JSON.parse(raw) as Saved) : null;
    if (!item || typeof item.savedAt !== 'number' || now - item.savedAt > MAX_AGE_MS) return null;
    if (item.kind === 'plan' && typeof item.plan?.planId === 'string') return item as LastBrowsed;
    if (
      item.kind === 'plans' &&
      typeof item.code === 'string' &&
      typeof item.name === 'string' &&
      typeof item.fromPrice === 'number' &&
      typeof item.planCount === 'number'
    ) {
      return item as LastBrowsed;
    }
    return null;
  } catch (error) {
    logger.warn('LAST_BROWSED_READ_FAILED', { error });
    return null;
  }
}

export async function clearLastBrowsed(): Promise<void> {
  await AsyncStorage.removeItem(LAST_BROWSED_KEY).catch((error) => logger.warn('LAST_BROWSED_CLEAR_FAILED', { error }));
}

/** True once anything was bought after the item was saved, whichever way it was paid for. */
export function isBoughtSince(item: LastBrowsed, lastPurchaseAt: number | undefined): boolean {
  return lastPurchaseAt !== undefined && lastPurchaseAt >= item.savedAt;
}

/**
 * The saved item, read again each time the screen comes into focus. `lastPurchaseAt` is the
 * newest purchase time in ms; a purchase after the item was saved hides it and deletes it.
 */
export function useLastBrowsed(lastPurchaseAt: number | undefined): LastBrowsed | null {
  const [item, setItem] = useState<LastBrowsed | null>(null);
  const isBought = item !== null && isBoughtSince(item, lastPurchaseAt);

  useEffect(() => {
    if (isBought) void clearLastBrowsed();
  }, [isBought]);

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;
      readLastBrowsed().then((saved) => {
        if (isCurrent) setItem(saved);
      });
      return () => {
        isCurrent = false;
      };
    }, []),
  );
  return isBought ? null : item;
}

/**
 * Saves a plan list once each time it is shown, when its plans load. A refetch after the user
 * went on to checkout must not replace that plan with the list. Pass no code while it is hidden.
 */
export function useSaveBrowsedPlans(code: string | undefined, plans: CataloguePlan[] | undefined): void {
  const savedCode = useRef<string | null>(null);
  useEffect(() => {
    if (!code) {
      savedCode.current = null;
      return;
    }
    const first = plans?.[0];
    if (!plans || !first?.serviceRegionName || savedCode.current === code) return;
    savedCode.current = code;
    void saveLastBrowsed({
      kind: 'plans',
      code,
      name: first.serviceRegionName,
      coverageType: first.coverageType,
      fromPrice: Math.min(...plans.map((plan) => plan.actualSellingPrice)),
      planCount: plans.length,
    });
  }, [code, plans]);
}
