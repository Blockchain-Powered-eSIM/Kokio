import type { CataloguePlan, ServiceRegionsResponse } from '@/lib/api/bff/catalogue';
import { findRegionCode, findSamePlan } from '../hooks/use-buy-again';

jest.mock('expo-router', () => ({ router: {} }));
jest.mock('@/lib/api/http-client', () => ({ __esModule: true, default: {} }));
jest.mock('@/providers/toast-context', () => ({ useToast: jest.fn() }));

const bought = {
  planId: 'uae-1gb', coverageType: 'LOCAL' as const, serviceRegionName: 'United Arab Emirates',
  data: 1, validity: 7, isUnlimited: false, sms: null, voice: null,
};
const sold = (overrides: Partial<CataloguePlan>) => ({ ...bought, ...overrides }) as CataloguePlan;

const regions: ServiceRegionsResponse = {
  countries: [{ code: 'AE', name: 'United Arab Emirates' }],
  regions: [{ code: 'EUROPE', name: 'Europe' }],
  globals: [{ code: 'GLOBAL', name: 'Global' }],
  customRegions: [{ code: 'CUSTOM_REGIONAL', name: 'Custom Regional' }],
};

describe('findSamePlan', () => {
  it('prefers the same plan ID over an equal plan', () => {
    const same = sold({});
    expect(findSamePlan([sold({ planId: 'other' }), same], bought)).toBe(same);
  });

  it('finds an equal plan for a top-up, ignoring absent allowances', () => {
    const equal = sold({ planId: 'other', sms: undefined, voice: undefined });
    expect(findSamePlan([equal], { ...bought, planId: 'uae-1gb-topup' })).toBe(equal);
  });

  it('matches unlimited data saved as null to the -1 the catalogue now sends', () => {
    const unlimited = sold({ planId: 'other', isUnlimited: true, data: -1 });
    expect(findSamePlan([unlimited], { ...bought, isUnlimited: true, data: null })).toBe(unlimited);
  });

  it.each<Partial<CataloguePlan>>([
    { data: 2 }, { validity: 30 }, { isUnlimited: true }, { serviceRegionName: 'Oman' }, { sms: 10 },
    { voice: 10 }, { coverageType: 'REGIONAL' },
  ])('does not swap in a plan that differs by %p', (difference) => {
    expect(findSamePlan([sold({ planId: 'other', ...difference })], bought)).toBeUndefined();
  });
});

describe('findRegionCode', () => {
  it.each([
    ['LOCAL', 'United Arab Emirates', 'AE'],
    ['REGIONAL', 'Europe', 'EUROPE'],
    ['GLOBAL', 'Global', 'GLOBAL'],
    ['CUSTOM_REGIONAL', 'Gulf', 'CUSTOM_REGIONAL'],
    ['LOCAL', 'Europe', undefined],
  ] as const)('looks up %s %s', (coverageType, serviceRegionName, code) => {
    expect(findRegionCode(regions, { ...bought, coverageType, serviceRegionName })).toBe(code);
  });
});
