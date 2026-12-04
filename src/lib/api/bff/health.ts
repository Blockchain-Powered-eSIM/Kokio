import api from '@/lib/api/http-client';

export async function checkBffHealth(): Promise<boolean> {
  try {
    // skipAuth: public endpoint - no DPoP proof needed
    await api.get('/health/ready', {}, { skipAuth: true, timeout: 3_000 });
    return true;
  } catch {
    return false;
  }
}
