import { parseCheckoutPlan, planSpeedInfo } from '../checkout-plan';

const PLAN = { catalogueId: 'us-1gb', actualSellingPrice: 5, isUnlimited: false, coverageType: 'LOCAL' };

describe('parseCheckoutPlan', () => {
  it('parses the JSON param and returns the same object for the same string', () => {
    const raw = JSON.stringify(PLAN);
    const first = parseCheckoutPlan(raw);
    expect(first).toEqual(PLAN);
    expect(parseCheckoutPlan(raw)).toBe(first);
  });

  it('returns null for missing or broken params', () => {
    expect(parseCheckoutPlan(undefined)).toBeNull();
    expect(parseCheckoutPlan('{not json')).toBeNull();
  });
});

describe('planSpeedInfo', () => {
  const BASIC =
    '1GB of data at unthrottled 5G (where available) speeds per 24 hours and thereafter unlimited data at 512kbs. The 24h period is calculated from the point the bundle is first used.';
  const PREMIUM = 'Full speed up to 5 GB/day, then slower speeds. Resets every 24 hours.';
  const coverage = (...types: string[]) => [{ countryCode: 'GB', networks: [{ name: 'EE', types }] }];

  it('shortens the Basic text and mentions 5G when a network has it', () => {
    expect(planSpeedInfo({ info: BASIC, countryWiseNetworkCoverages: coverage('4G', '5G') })).toEqual({
      speed: '1 GB/day at full speed, then unlimited at 512 kbps. 5G where available.',
      note: 'The daily limit resets every 24 hours from first use.',
    });
  });

  it('keeps the Premium daily amount and leaves 5G out when no network has it', () => {
    expect(planSpeedInfo({ info: PREMIUM, countryWiseNetworkCoverages: coverage('4G') })).toEqual({
      speed: '5 GB/day at full speed, then unlimited at slower speeds.',
      note: 'The daily limit resets every 24 hours.',
    });
  });

  it('shows text it does not recognise as it came', () => {
    const info = '2GB at full speed per 24 hours.';
    expect(planSpeedInfo({ info, countryWiseNetworkCoverages: coverage('5G') })).toEqual({ note: info });
  });

  it('returns nothing for a plan without info', () => {
    expect(planSpeedInfo({ info: null })).toEqual({});
  });
});
