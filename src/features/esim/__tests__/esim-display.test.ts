import type { ESimDocument, ESimUsage, PlanHistoryEntry } from '@/lib/api/bff/esim';
import type { CataloguePlan } from '@/lib/api/bff/catalogue';
import {
  displayItemForPlanId, esimDocToDisplayItem, hasNothingLeft, planForOrder, remainingData,
} from '../esim-display';

type Status = PlanHistoryEntry['bundleStatus'];

// One plan per status: the original purchase first, then top-ups.
function makeEsim(...statuses: Status[]): ESimDocument {
  return {
    planHistory: statuses.map((bundleStatus, i) => ({ orderId: `order-${i}`, data: i + 1, bundleStatus })),
  } as ESimDocument;
}

function state(usage?: Partial<ESimUsage>) {
  const base = { remaining: null, total: null, isUnlimited: false, expiresAt: null, usageError: null };
  return { usage: usage && ({ ...base, ...usage } as ESimUsage), isLoading: false, isError: false };
}

const textFor = (doc: ESimDocument, usage?: Partial<ESimUsage>, orderId?: string) =>
  remainingData(doc, state(usage), orderId ? planForOrder(doc, orderId) : undefined).text;

describe('remainingData for a whole eSIM', () => {
  it('shows the live figure while a plan is active', () => {
    expect(remainingData(makeEsim('ACTIVE'), state({ remaining: 0.22 }))).toEqual({ text: '0.22 GB', isLive: true });
  });

  it.each<[string, Status[], Partial<ESimUsage> | undefined, string]>([
    ['every plan is used up', ['FINISHED', 'FINISHED'], {}, 'Data exhausted'],
    ['plans are used up or expired', ['EXPIRED', 'FINISHED'], {}, 'Data exhausted'],
    ['every plan expired', ['EXPIRED'], {}, 'Expired'],
    ['usage reports zero', ['ACTIVE'], { remaining: 0 }, 'Data exhausted'],
    ['an active plan ended before its status synced', ['ACTIVE'], {}, 'Data exhausted'],
    ['an active plan reports no data figure', ['ACTIVE'], { expiresAt: '2026-12-05' }, 'Unavailable'],
    ['a top-up waits after the first plan ended', ['FINISHED', 'QUEUED'], {}, 'Top-up queued'],
    ['the first plan has not started', ['QUEUED'], {}, 'Not started'],
    ['usage failed', ['ACTIVE'], { usageError: 'down' }, 'Unavailable'],
    ['usage never arrived', ['ACTIVE'], undefined, 'Unavailable'],
    ['the plan is unlimited', ['ACTIVE'], { isUnlimited: true }, 'Unlimited'],
    ['there are no plans', [], {}, 'Unavailable'],
  ])('when %s', (_case, statuses, usage, expected) => {
    expect(textFor(makeEsim(...statuses), usage)).toBe(expected);
  });
});

describe('remainingData for one plan', () => {
  it('keeps a waiting top-up apart from the plan in use', () => {
    const doc = makeEsim('ACTIVE', 'QUEUED');
    expect(textFor(doc, { remaining: 0.22 }, 'order-0')).toBe('0.22 GB');
    expect(textFor(doc, { remaining: 0.22 }, 'order-1')).toBe('Top-up queued');
  });

  it('does not show the top-up figure on the plan that ran out', () => {
    const doc = makeEsim('FINISHED', 'ACTIVE');
    expect(textFor(doc, { remaining: 1 }, 'order-0')).toBe('Data exhausted');
    expect(textFor(doc, { remaining: 1 }, 'order-1')).toBe('1.00 GB');
  });
});

describe('hasNothingLeft', () => {
  type Activation = ESimDocument['activationStatus'];
  it.each<[string, Activation, Status[], Partial<ESimUsage> | undefined, boolean]>([
    ['data is left', 'INSTALLED', ['ACTIVE'], { remaining: 1 }, false],
    ['the plan is unlimited', 'INSTALLED', ['ACTIVE'], { isUnlimited: true }, false],
    ['data is used up', 'INSTALLED', ['FINISHED'], {}, true],
    ['a queued top-up is left', 'INSTALLED', ['FINISHED', 'QUEUED'], {}, false],
    ['usage is not known', 'INSTALLED', ['ACTIVE'], undefined, false],
    ['the eSIM is deactivated', 'DEACTIVATED', ['ACTIVE'], undefined, true],
    ['the eSIM is unavailable', 'UNAVAILABLE', ['ACTIVE'], undefined, true],
  ])('when %s', (_case, activationStatus, statuses, usage, expected) => {
    const doc = { ...makeEsim(...statuses), activationStatus };
    expect(hasNothingLeft(doc, remainingData(doc, state(usage)))).toBe(expected);
  });

  it('waits while usage is loading', () => {
    const doc = { ...makeEsim('ACTIVE'), activationStatus: 'INSTALLED' as const };
    const loading = remainingData(doc, { usage: undefined, isLoading: true, isError: false });
    expect(hasNothingLeft(doc, loading)).toBe(false);
  });
});

describe('displayItemForPlanId', () => {
  const owned = { planHistory: [{ planId: 'uae', data: 1 }] } as ESimDocument;
  const sold = { planId: 'oman', data: 5 } as CataloguePlan;

  it('reads a plan the user already has, then the catalogue', () => {
    expect(displayItemForPlanId('uae', [owned], [sold])?.data).toBe(1);
    expect(displayItemForPlanId('oman', [owned], [sold])?.data).toBe(5);
    expect(displayItemForPlanId('peru', [owned], [sold])).toBeUndefined();
  });
});

describe('esimDocToDisplayItem', () => {
  it('uses the given plan, or the newest one', () => {
    const doc = makeEsim('FINISHED', 'ACTIVE');
    expect(esimDocToDisplayItem(doc, planForOrder(doc, 'order-0')).data).toBe(1);
    expect(esimDocToDisplayItem(doc).data).toBe(2);
  });
});
