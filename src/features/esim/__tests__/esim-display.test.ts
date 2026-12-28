import type { ESimDocument, ESimUsage, PlanHistoryEntry } from '@/lib/api/bff/esim';
import type { CataloguePlan } from '@/lib/api/bff/catalogue';
import {
  displayItemForLabel, displayItemForPlanId, esimDocToDisplayItem, hasNothingLeft, lastPurchaseTime, planForOrder, remainingData,
  selectEsimWallets, selectHomeEsims,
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

describe('selectHomeEsims', () => {
  // `day` is the purchase day, so a higher one is newer.
  const esim = (day: number, activationStatus: ESimDocument['activationStatus'], ...statuses: Status[]) => ({
    ...makeEsim(...statuses), eSimRef: `${day}`, activationStatus, createdAt: `2026-11-0${day}T00:00:00Z`,
  });
  const shown = (esims: ESimDocument[], usage?: Partial<ESimUsage>) =>
    selectHomeEsims(esims, (doc) => remainingData(doc, state(usage))).map((doc) => doc.eSimRef);

  it('shows every usable eSIM first, then the last two whose data ended', () => {
    const esims = [
      esim(1, 'INSTALLED', 'ACTIVE'), esim(2, 'INSTALLED', 'FINISHED'), esim(3, 'RELEASED', 'QUEUED'),
      esim(4, 'INSTALLED', 'EXPIRED'), esim(5, 'INSTALLED', 'FINISHED'),
    ];
    expect(shown(esims, { remaining: 1 })).toEqual(['3', '1', '5', '4']);
  });

  it('shows only the last two when all have ended', () => {
    expect(shown([1, 2, 3].map((day) => esim(day, 'INSTALLED', 'FINISHED')))).toEqual(['3', '2']);
  });

  it('keeps a used up eSIM with a queued top-up among the usable ones', () => {
    expect(shown([esim(1, 'INSTALLED', 'FINISHED', 'QUEUED'), esim(2, 'INSTALLED', 'FINISHED')], {})).toEqual(['1', '2']);
  });

  it('shows a dead eSIM only when its data ended', () => {
    expect(shown([esim(1, 'DEACTIVATED', 'ACTIVE'), esim(2, 'UNAVAILABLE', 'QUEUED')])).toEqual([]);
    expect(shown([esim(1, 'DEACTIVATED', 'FINISHED')])).toEqual(['1']);
  });

  it('keeps an installed eSIM whose usage is not known', () => {
    expect(shown([esim(1, 'INSTALLED', 'ACTIVE')])).toEqual(['1']);
  });
});

describe('selectEsimWallets', () => {
  const esim = (day: number, activationStatus: ESimDocument['activationStatus'], esimId?: string) => ({
    ...makeEsim('ACTIVE'), eSimRef: `${day}`, activationStatus, esimId, createdAt: `2026-11-0${day}T00:00:00Z`,
  }) as ESimDocument;

  it('lists wallets and those being set up together, newest first', () => {
    const esims = [
      esim(1, 'INSTALLED', '0x1'), esim(4, 'DEACTIVATED', '0x4'), esim(3, 'RELEASED'), esim(2, 'DEACTIVATED'),
    ];
    expect(selectEsimWallets(esims).map((doc) => doc.eSimRef)).toEqual(['4', '3', '1']);
  });
});

describe('displayItemForLabel', () => {
  const countries = [{ name: 'Oman', flag: 'https://flag/om.png' }];

  it('reads the labels checkout saves', () => {
    expect(displayItemForLabel('Oman · 7 Days · 0.5GB', countries)).toMatchObject({
      serviceRegionName: 'Oman', serviceRegionFlag: 'https://flag/om.png', validity: 7, data: 0.5, isUnlimited: false,
    });
    expect(displayItemForLabel('Oman · 30 Days · Unlimited', countries)).toMatchObject({
      validity: 30, data: null, isUnlimited: true,
    });
    expect(displayItemForLabel('Oman', countries)).toMatchObject({ validity: null, data: null });
  });

  it.each([undefined, '', 'Europe · 7 Days · 1GB'])('gives nothing for %p', (label) => {
    expect(displayItemForLabel(label, countries)).toBeUndefined();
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

  it('keeps the unlimited tier', () => {
    const doc = { planHistory: [{ planId: 'uae', isUnlimited: true, unlimitedTier: 'PREMIUM' }] } as ESimDocument;
    expect(esimDocToDisplayItem(doc).unlimitedTier).toBe('PREMIUM');
  });
});

describe('lastPurchaseTime', () => {
  const bought = (...dates: string[]) =>
    ({ planHistory: dates.map((purchaseDate) => ({ purchaseDate })) }) as ESimDocument;

  it('is the newest purchase across every eSIM, top-ups included', () => {
    const newest = '2026-12-02T10:00:00.000Z';
    expect(lastPurchaseTime([bought('2026-11-01T00:00:00.000Z'), bought('2026-11-20T00:00:00.000Z', newest)]))
      .toBe(Date.parse(newest));
  });

  it('is undefined with no dated purchase', () => {
    expect(lastPurchaseTime([])).toBeUndefined();
    expect(lastPurchaseTime([bought('not a date')])).toBeUndefined();
  });
});
