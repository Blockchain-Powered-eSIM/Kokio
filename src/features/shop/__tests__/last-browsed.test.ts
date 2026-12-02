import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CataloguePlan } from '@/lib/api/bff/catalogue';
import { LAST_BROWSED_KEY } from '@/lib/storage/keys';
import { clearLastBrowsed, isBoughtSince, readLastBrowsed, saveLastBrowsed, type LastBrowsed } from '../last-browsed';

const DAY_MS = 24 * 60 * 60 * 1000;
const plan = { planId: 'jp-1gb', serviceRegionName: 'Japan', coverageType: 'LOCAL' } as CataloguePlan;

beforeEach(() => AsyncStorage.clear());

describe('last browsed', () => {
  it('keeps one item, replaced by the next one saved', async () => {
    await saveLastBrowsed({ kind: 'plans', code: 'JP', name: 'Japan', coverageType: 'LOCAL', fromPrice: 4.5, planCount: 12 });
    await saveLastBrowsed({ kind: 'plan', plan });
    expect(await readLastBrowsed()).toMatchObject({ kind: 'plan', plan: { planId: 'jp-1gb' } });
  });

  it('forgets an item older than 7 days', async () => {
    await saveLastBrowsed({ kind: 'plan', plan });
    expect(await readLastBrowsed(Date.now() + 6 * DAY_MS)).not.toBeNull();
    expect(await readLastBrowsed(Date.now() + 8 * DAY_MS)).toBeNull();
  });

  it('ignores saved data it does not recognise', async () => {
    await AsyncStorage.setItem(LAST_BROWSED_KEY, JSON.stringify({ kind: 'plan', plan: {}, savedAt: Date.now() }));
    expect(await readLastBrowsed()).toBeNull();
    await AsyncStorage.setItem(LAST_BROWSED_KEY, 'not json');
    expect(await readLastBrowsed()).toBeNull();
  });

  it('counts as bought only once a purchase is newer than the saved item', () => {
    const item: LastBrowsed = { kind: 'plan', plan, savedAt: 1_000 };
    expect(isBoughtSince(item, undefined)).toBe(false);
    expect(isBoughtSince(item, 999)).toBe(false);
    expect(isBoughtSince(item, 1_000)).toBe(true);
    expect(isBoughtSince(item, 5_000)).toBe(true);
  });

  it('clears after a purchase', async () => {
    await saveLastBrowsed({ kind: 'plan', plan });
    await clearLastBrowsed();
    expect(await readLastBrowsed()).toBeNull();
  });
});
