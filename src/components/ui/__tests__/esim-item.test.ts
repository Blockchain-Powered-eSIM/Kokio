import { allowanceDisplay, UNLIMITED_ALLOWANCE } from '../esim-item';

jest.mock('expo-router', () => ({ router: {} }));

describe('allowanceDisplay', () => {
  it('shows the amount with its unit', () => {
    expect(allowanceDisplay(100, 'Mins')).toEqual({ value: 100, suffix: 'Mins' });
  });

  it('shows Unlimited for the -1 marker', () => {
    expect(allowanceDisplay(UNLIMITED_ALLOWANCE, 'SMS')).toEqual({ value: 'Unlimited', suffix: '' });
  });

  it('shows Unlimited for unlimited data whatever the stored value', () => {
    expect(allowanceDisplay(null, 'GB', true)).toEqual({ value: 'Unlimited', suffix: '' });
  });

  it('passes a missing allowance through, so the row stays hidden', () => {
    expect(allowanceDisplay(null, 'SMS')).toEqual({ value: null, suffix: 'SMS' });
  });
});
