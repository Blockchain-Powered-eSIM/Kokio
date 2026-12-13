import type { OrderListItem, OrderPricing } from '@/lib/api/bff/order';
import type { Palette } from '@/theme/colors';

const STATUS_LABELS: Record<string, string> = {
  // Order lifecycle
  PENDING:                         'Pending',
  PROCESSING:                      'Processing',
  COMPLETED:                       'Completed',
  FAILED:                          'Failed',
  CANCELLED:                       'Cancelled',
  // Payment
  PAYMENT_PENDING:                 'Payment Pending',
  PAYMENT_VERIFIED:                'Payment Verified',
  PAYMENT_FAILED:                  'Payment Failed',
  // On-chain recording
  ON_CHAIN_SUBMITTED:              'Recording on Chain',
  ON_CHAIN_FAILED:                 'Chain Recording Failed',
  // Vendor fulfilment
  VENDOR_PROCESSING:               'Provisioning',
  VENDOR_RETRY_PENDING:            'Provisioning (Retrying)',
  VENDOR_FAILED:                   'Provisioning Failed',
  VENDOR_FULFILMENT_FAILED:        'Fulfilment Failed',
  // eSIM provisioning
  ESIM_PROVISIONED:                'eSIM Ready',
  ESIM_PROVISIONED_PENDING_CHAIN:  'eSIM Ready',
  ESIM_PROVISION_FAILED:           'Provisioning Failed',
  ESIM_DELIVERY_FAILED:            'Delivery Failed',
  // eSIM activation status (ESimDocument.activationStatus)
  CREATED:                         'Registered',
  ACTIVE:                          'Active',
  SUSPENDED:                       'Suspended',
  REVOKED:                         'Revoked',
  ABANDONED:                       'Abandoned',
  EXPIRED:                         'Expired',
};

/** Map a raw status enum string to a user-facing label. */
export function labelForStatus(status?: string | null): string {
  if (!status) return '';
  return STATUS_LABELS[status] ?? status.replace(/_/g, ' ');
}

type StatusTone = 'statusSuccess' | 'statusWarning' | 'statusDanger' | 'statusNeutral';

const STATUS_TONES: Record<string, StatusTone> = {
  COMPLETED:                       'statusSuccess',
  ESIM_PROVISIONED:                'statusSuccess',
  ESIM_PROVISIONED_PENDING_CHAIN:  'statusSuccess',
  ACTIVE:                          'statusSuccess',
  PROCESSING:                      'statusWarning',
  PENDING:                         'statusWarning',
  PAYMENT_PENDING:                 'statusWarning',
  PAYMENT_VERIFIED:                'statusWarning',
  ON_CHAIN_SUBMITTED:              'statusWarning',
  VENDOR_PROCESSING:               'statusWarning',
  VENDOR_RETRY_PENDING:            'statusWarning',
  SUSPENDED:                       'statusWarning',
  FAILED:                          'statusDanger',
  CANCELLED:                       'statusDanger',
  PAYMENT_FAILED:                  'statusDanger',
  ON_CHAIN_FAILED:                 'statusDanger',
  VENDOR_FAILED:                   'statusDanger',
  VENDOR_FULFILMENT_FAILED:        'statusDanger',
  ESIM_PROVISION_FAILED:           'statusDanger',
  ESIM_DELIVERY_FAILED:            'statusDanger',
  REVOKED:                         'statusDanger',
};

/** Text colour for an order status in the current theme. */
export function colorForStatus(status: string | null | undefined, colors: Palette): string {
  return colors[(status && STATUS_TONES[status]) || 'statusNeutral'];
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  FIAT:          'Card',
  CRYPTO:        'Crypto',
  DEVICE_WALLET: 'Kokio Wallet',
  COUPON:        'Coupon',
};

export function labelForPaymentMethod(method?: string | null): string {
  if (!method) return '';
  return PAYMENT_METHOD_LABELS[method] ?? method.replace(/_/g, ' ');
}

export function labelForPricing(
  pricing?: OrderPricing | null,
  fallbackMethod?: string | null,
): string {
  if (!pricing) return labelForPaymentMethod(fallbackMethod);
  const parts: string[] = [];
  if (pricing.railAmountCents > 0) parts.push(labelForPaymentMethod(pricing.paymentMethod));
  if (pricing.codeDiscountCents > 0) {
    parts.push(pricing.codeKind === 'REFERRAL' ? 'Referral' : 'Coupon');
  }
  if (pricing.creditAppliedCents > 0) parts.push('Credit');
  if (parts.length === 0) return labelForPaymentMethod(pricing.paymentMethod || fallbackMethod);
  return parts.join(' + ');
}

export const PROMOTION_CAPTURE_FAILED = 'PROMOTION_CAPTURE_FAILED';

export function isUserActionableManualReview(
  flagged?: boolean | null,
  reason?: string | null,
): boolean {
  if (reason === PROMOTION_CAPTURE_FAILED) return false;
  return !!flagged;
}

/** Whether the order adds a plan to an eSIM the user already has. */
export function isTopupOrder(order: Pick<OrderListItem, 'isNewESim'>): boolean {
  return order.isNewESim === false;
}

/** Inline polling message shown in checkout loading overlay. */
export function pollingLabel(status: string): string {
  const map: Record<string, string> = {
    PAYMENT_PENDING:    'Confirming payment...',
    PAYMENT_VERIFIED:   'Payment confirmed. Provisioning eSIM...',
    ON_CHAIN_SUBMITTED: 'Recording on chain...',
    VENDOR_PROCESSING:  'Provisioning eSIM...',
    VENDOR_RETRY_PENDING: 'Provisioning eSIM...',
    ESIM_PROVISIONED_PENDING_CHAIN: 'Almost done...',
    ESIM_PROVISIONED:   'eSIM ready!',
    COMPLETED:          'Order complete!',
  };
  return map[status] ?? labelForStatus(status);
}
