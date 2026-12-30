import { applyShopFilters, DEFAULT_SHOP_FILTERS, isShopFiltersActive } from '../shop-filters';

const plan = (planType: 'DATA' | 'DATA_CALLS_SMS', actualSellingPrice: number) =>
  ({ planType, actualSellingPrice, data: 1, isUnlimited: false, validity: 7 });
const data = plan('DATA', 4);
const calls = plan('DATA_CALLS_SMS', 6);

describe('plan type filter', () => {
  it('keeps every plan type by default', () => {
    expect(isShopFiltersActive(DEFAULT_SHOP_FILTERS)).toBe(false);
    expect(applyShopFilters([data, calls], DEFAULT_SHOP_FILTERS)).toEqual([data, calls]);
  });

  it('keeps only the chosen plan type', () => {
    const filters = { ...DEFAULT_SHOP_FILTERS, planType: 'DATA_CALLS_SMS' as const };
    expect(isShopFiltersActive(filters)).toBe(true);
    expect(applyShopFilters([data, calls], filters)).toEqual([calls]);
  });

  it('works together with the other filters', () => {
    const filters = { ...DEFAULT_SHOP_FILTERS, planType: 'DATA_CALLS_SMS' as const, price: 'UNDER_5' as const };
    expect(applyShopFilters([data, calls], filters)).toEqual([]);
  });
});
