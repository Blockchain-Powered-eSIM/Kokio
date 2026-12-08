// Tests for the health check: reading this platform's app versions from the reply.

import { Platform } from 'react-native';
import api from '@/lib/api/http-client';
import { checkBffHealth } from '../health';

jest.mock('@/lib/api/http-client', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

const mockGet = api.get as jest.MockedFunction<typeof api.get>;

// Trimmed from a real /health/ready reply.
const REPLY = {
  success: true,
  data: {
    checks: {
      client: {
        ios: { minimumClientVersion: '2.0.0', latestClientVersion: '2.1.0' },
        android: { minimumClientVersion: '1.9.0', latestClientVersion: '2.2.0' },
      },
    },
  },
};

beforeEach(() => jest.clearAllMocks());

describe('checkBffHealth', () => {
  it("reads this platform's versions", async () => {
    mockGet.mockResolvedValueOnce(REPLY);
    const expected = Platform.OS === 'ios'
      ? { minClientVersion: '2.0.0', latestClientVersion: '2.1.0' }
      : { minClientVersion: '1.9.0', latestClientVersion: '2.2.0' };
    expect(await checkBffHealth()).toEqual({ healthy: true, clientVersions: expected });
  });

  it('is healthy without versions when the reply has none', async () => {
    mockGet.mockResolvedValueOnce({ success: true, data: {} });
    expect(await checkBffHealth()).toEqual({ healthy: true, clientVersions: undefined });
  });

  it('is unhealthy when the request fails', async () => {
    mockGet.mockRejectedValueOnce(new Error('503'));
    expect(await checkBffHealth()).toEqual({ healthy: false });
  });
});
