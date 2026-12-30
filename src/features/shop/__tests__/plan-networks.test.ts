import { networkSpeeds } from '../plan-networks';

describe('networkSpeeds', () => {
  it('lists speeds slowest first, whatever order they come in', () => {
    expect(networkSpeeds(['4G', '5G', '2G', '3G'])).toBe('2G 3G 4G 5G');
  });

  it('shows LTE as 4G and drops repeats', () => {
    expect(networkSpeeds(['LTE', '4G', '5G', '5G'])).toBe('4G 5G');
  });

  it('is empty when the network lists no speeds', () => {
    expect(networkSpeeds()).toBe('');
  });
});
