import type { components } from './generated/kokio-bff';
import { unwrapBffResponse } from './client';
import api from '@/lib/api/http-client';

type AccountResponse       = components['schemas']['AccountResponse'];
type ReferralResponse      = components['schemas']['ReferralResponse'];
type CreditHistoryResponse = components['schemas']['CreditHistoryResponse'];
type ActivityResponse      = components['schemas']['ActivityResponse'];
export type ActivityEntry  = ActivityResponse['items'][number];

export type { AccountResponse, ReferralResponse, CreditHistoryResponse, ActivityResponse };

/**
 * Wallet-derivation material (pubKeyX/pubKeyY/salt/deviceWalletAddress) the client SDK needs 
 * to reconstruct the smart account after a reinstall.
 * Identity is resolved server-side from the JWT, so there are no params. Requires a recent step-up assertion.
 */
export function getAccount(): Promise<AccountResponse> {
  return unwrapBffResponse<AccountResponse>(api.get('/account'));
}

export function getReferral(): Promise<ReferralResponse> {
  return unwrapBffResponse<ReferralResponse>(api.get('/account/referral'));
}

export function getCredit(
  params?: { page?: number; pageSize?: number },
): Promise<CreditHistoryResponse> {
  return unwrapBffResponse<CreditHistoryResponse>(api.get('/account/credit', params));
}

/**
 * The device wallet's newest on-chain activity (TRANSFER/PRICE_CAP), newest first, at most
 * 25 entries. Tracking starts from wallet deployment - no backfill, no pagination.
 */
export function getAccountActivity(): Promise<ActivityResponse> {
  return unwrapBffResponse<ActivityResponse>(api.get('/account/activity'));
}

// Permanently delete the authenticated device's account. IRREVERSIBLE.
export async function deleteAccount(): Promise<void> {
  await api.delete('/account', { ...api.getConfig() });
}
