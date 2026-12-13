import { Platform } from 'react-native';
import api from '@/lib/api/http-client';

/** The app versions the backend asks this platform to run. */
export interface ClientVersions {
  minClientVersion?: string | null;
  latestClientVersion?: string | null;
}

export interface BffHealth {
  healthy: boolean;
  /** Missing when the check failed or the backend sent none. */
  clientVersions?: ClientVersions;
}

// Only the part of the reply the app reads. The generated types do not list `client` yet.
type PlatformVersions = { minimumClientVersion?: string; latestClientVersion?: string };
type ReadyReply = { data?: { checks?: { client?: Partial<Record<string, PlatformVersions>> } } };

export async function checkBffHealth(): Promise<BffHealth> {
  try {
    // skipAuth: public endpoint - no DPoP proof needed
    const reply = (await api.get('/health/ready', {}, { skipAuth: true, timeout: 3_000 })) as ReadyReply;
    const versions = reply?.data?.checks?.client?.[Platform.OS];
    return {
      healthy: true,
      clientVersions: versions && {
        minClientVersion: versions.minimumClientVersion,
        latestClientVersion: versions.latestClientVersion,
      },
    };
  } catch {
    return { healthy: false };
  }
}
