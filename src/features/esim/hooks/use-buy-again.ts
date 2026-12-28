import { useCallback, useRef, useState } from 'react';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { getServiceRegions, type CataloguePlan, type ServiceRegionsResponse } from '@/lib/api/bff/catalogue';
import type { PlanHistoryEntry } from '@/lib/api/bff/esim';
import { formatBffError } from '@/lib/api/bff/errors';
import { logger } from '@/lib/logger';
import { useToast } from '@/providers/toast-context';
import { catalogueQuery } from '@/features/shop/hooks/use-catalogue';
import { openPlansFromOutsideShop } from '@/features/shop/shop-navigation';

/** A bought plan, or a catalogue plan, whose validity can be null. */
export type PurchasedPlan = Pick<
  PlanHistoryEntry,
  'planId' | 'coverageType' | 'serviceRegionName' | 'data' | 'isUnlimited' | 'unlimitedTier' | 'sms' | 'voice'
> & { validity: number | null };

/** Plan history keeps only the region's name, and the catalogue is looked up by code. */
export function findRegionCode(regions: ServiceRegionsResponse, plan: PurchasedPlan): string | undefined {
  // Every custom region shares one code, so its own name is not in the list.
  if (plan.coverageType === 'CUSTOM_REGIONAL') return regions.customRegions[0]?.code;
  const list = { LOCAL: regions.countries, REGIONAL: regions.regions, GLOBAL: regions.globals }[plan.coverageType];
  return list.find((region) => region.name === plan.serviceRegionName)?.code;
}

/** The same plan, or an equal one: a top-up's plan ID is never sold as a new eSIM. */
export function findSamePlan(plans: CataloguePlan[], bought: PurchasedPlan): CataloguePlan | undefined {
  return (
    plans.find((plan) => plan.planId === bought.planId) ??
    plans.find(
      (plan) =>
        plan.coverageType === bought.coverageType &&
        plan.serviceRegionName === bought.serviceRegionName &&
        plan.isUnlimited === bought.isUnlimited &&
        // Older purchases have no tier. They match no tiered plan, so the user picks Basic or Premium.
        (plan.unlimitedTier ?? null) === (bought.unlimitedTier ?? null) &&
        plan.validity === bought.validity &&
        // Unlimited data was stored as null before -1 took its place, so it is matched on isUnlimited alone.
        (plan.isUnlimited || (plan.data ?? null) === (bought.data ?? null)) &&
        (plan.sms ?? null) === (bought.sms ?? null) &&
        (plan.voice ?? null) === (bought.voice ?? null),
    )
  );
}

/**
 * Opens checkout for a bought plan at today's price, or its region's plans when it is no longer sold.
 * `loadingKey` is the key passed for the card whose button is working, so only that one shows a spinner.
 */
export function useBuyAgain() {
  const queryClient = useQueryClient();
  const { showMessage } = useToast();
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const inFlight = useRef(false);

  const buyAgain = useCallback(async (bought: PurchasedPlan | undefined, key: string) => {
    if (!bought || inFlight.current) return;
    inFlight.current = true;
    setLoadingKey(key);
    try {
      const code = findRegionCode(await getServiceRegions(), bought);
      const plans = code
        ? (await queryClient.fetchQuery(catalogueQuery({ serviceRegionCode: code }))).plans
        : [];
      const plan = findSamePlan(plans, bought);

      // The shop and the region's plans go under checkout, so going back leads to more plans there.
      if (code) openPlansFromOutsideShop(code, bought.coverageType === 'LOCAL');
      else router.navigate('/(tabs)/(shop)');
      if (plan) {
        router.push({
          pathname: '/(tabs)/(shop)/checkout/[id]',
          params: { id: plan.catalogueId, item: JSON.stringify(plan) },
        });
      } else {
        showMessage('This plan is no longer available. Pick another one.', 'info');
      }
    } catch (err) {
      logger.error('BUY_AGAIN_FAILED', { err });
      showMessage(formatBffError(err), 'error');
    } finally {
      inFlight.current = false;
      setLoadingKey(null);
    }
  }, [queryClient, showMessage]);

  return { buyAgain, loadingKey };
}
