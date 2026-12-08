import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useQueryClient } from "@tanstack/react-query";
import type { Esim } from "@/components/ui/esim-item";
import { useToast } from "@/providers/toast-context";
import { useKokio } from "@/hooks/use-kokio";
import {
  isOrderSuccess, isPaymentConfirmed, OrderPollTimeoutError, pollOrderStatus, TERMINAL_ORDER_STATUSES,
} from "@/lib/api/bff/order";
import type { CreateOrderRequest, CreateOrderResponse, OrderStatusResponse, PollUpdate } from "@/lib/api/bff/order";
import { formatBffError } from "@/lib/api/bff/client";
import { resolveBffErrorMessage } from "@/lib/api/bff/errors";
import {
  CREDIT_BALANCE_KEY, DEVICE_ESIMS_KEY, DEVICE_ORDERS_KEY, ESIM_COMPATIBILITY_KEY, ESIM_USAGE_ALL_KEY,
  ESIM_USAGE_KEY, PENDING_ORDERS_KEY,
} from "@/lib/query-keys";
import { removePendingOrder } from "@/features/orders/hooks/use-pending-orders";
import { PASSKEY_LABEL, RADIO_KEYS } from "@/lib/constants/app";
import { logger } from "@/lib/logger";
import { useAuthStore } from "@/lib/auth/auth-store";
import { pollingLabel, isUserActionableManualReview } from "@/features/orders/order-status";
import { formatOnChainError, isUserCancelledPasskeyError } from "@/lib/chain/format-on-chain-error";
import { CODE_ERROR_CODES, MAPPED_ORDER_ERROR_CODES } from "../checkout-errors";
import { DisallowedCallError, type CheckoutIntent } from "@/lib/chain/allowed-calls";
import { WALLET_NOT_READY_MESSAGE } from "@/lib/constants/wallet";
import { sendDeviceWalletPayment, waitForDeviceWalletOrder } from "../device-wallet-payment";
import { clearSavedOrder, setSavedOrderPaymentStarted } from "../saved-order";
import { formatPlanLabel } from "../esim-order";
import { clearLastBrowsed } from "@/features/shop/last-browsed";
import { useCreateOrder, StripeCancelledError, StripeSheetError, OrderCreationError } from "./use-create-order";
import type { TopupSelection } from "./use-topup-selection";

// Creating an order needs a passkey check within this window, so an older one brings up Face ID first.
const STEP_UP_WINDOW_MS = 5 * 60 * 1000;

// Only picks the loading text; the backend still decides whether to ask.
// Closes the shop screens above the first one before leaving checkout. When checkout is the only screen (opened
// from Home's Continue card), there is nothing to close and dismissAll would fail.
function closeShopScreens(): void {
  if (router.canDismiss()) router.dismissAll();
}

function needsIdentityCheck(): boolean {
  const authTime = useAuthStore.getState().tokens?.auth_time;
  return !authTime || Date.now() - authTime * 1000 > STEP_UP_WINDOW_MS;
}

type CheckoutSubmitOptions = {
  eSimItem: Esim;
  selectedPaymentMethod: string | undefined;
  applyAsTopup: boolean;
  compatibleTopUpEsimRef: string | undefined;
  buildOrderRequest: (topup: TopupSelection) => CreateOrderRequest;
  buildTopupEsimLabel: (eSimRef: string, iccid?: string) => string;
  onOrderCompleted: () => void;
  onCodeRejected: (message: string) => void;
  refetchCredit: () => void;
  refreshPreview: () => void;
  // The amount on the Pay button in USD cents, or undefined while it is still loading.
  shownPriceCents: number | undefined;
};

/** Places the order, runs the chosen payment flow, and tracks the result shown to the user. */
export function useCheckoutSubmit({
  eSimItem,
  selectedPaymentMethod,
  applyAsTopup,
  compatibleTopUpEsimRef,
  buildOrderRequest,
  buildTopupEsimLabel,
  onOrderCompleted,
  onCodeRejected,
  refetchCredit,
  refreshPreview,
  shownPriceCents,
}: CheckoutSubmitOptions) {
  const { kokio }     = useKokio();
  const { showMessage } = useToast();
  const queryClient   = useQueryClient();

  const [showSuccessModal, setShowSuccessModal]           = useState(false);
  const [isCheckoutLoading, setIsCheckoutLoading]         = useState(false);
  const [loadingMessage, setLoadingMessage]               = useState('');
  const [helioChargeToken, setHelioChargeToken]           = useState<string | null>(null);
  const [helioCorrelationId, setHelioCorrelationId]       = useState<string | null>(null);
  const [pendingHelioOrder, setPendingHelioOrder]         = useState<CreateOrderResponse | null>(null);
  const [orderResponse, setOrderResponse]                 = useState<OrderStatusResponse | null>(null);
  const [topupSuccessInfo, setTopupSuccessInfo]           = useState<{ fromLabel: string; toLabel: string } | null>(null);
  const [processingVariant, setProcessingVariant]         = useState<'processing' | 'confirming' | null>(null);
  const [showManualReviewModal, setShowManualReviewModal] = useState(false);
  const [failedOrderInfo, setFailedOrderInfo]             = useState<{
    orderStatus: string;
    referenceId: string | null;
    manualReviewReason?: string | null;
  } | null>(null);

  const orderCorrelationRef = useRef<string | null>(null);
  const handlePollUpdate    = useCallback(
    (update: PollUpdate) => {
      setLoadingMessage(update.kind === 'status' ? pollingLabel(update.orderStatus) : 'Retrying...');
    },
    [],
  );
  const createOrderMutation = useCreateOrder({
    onOrderCreated: async (correlationId) => {
      orderCorrelationRef.current = correlationId;
    },
    onPollUpdate: handlePollUpdate,
  });

  // Set synchronously at the start of each handleCheckout call, read by
  // handleOrderResult whenever that order's result eventually resolves -
  // see handleOrderResult for why this can't just be component state.
  const topupSelectionRef = useRef<TopupSelection>({ applyAsTopup: false });

  const handleOrderResult = useCallback(async (
    order: OrderStatusResponse | null,
    correlationId?: string | null,
  ) => {
    if (!order) {
      showMessage('Unable to confirm order status. Check Order History in Settings.', 'info');
      return;
    }
    if (correlationId && TERMINAL_ORDER_STATUSES.has(order.orderStatus)) await clearSavedOrder(correlationId);
    if (isOrderSuccess(order.orderStatus)) {
      onOrderCompleted();
      void clearLastBrowsed();
      queryClient.invalidateQueries({ queryKey: [DEVICE_ESIMS_KEY] });
      queryClient.invalidateQueries({ queryKey: [DEVICE_ORDERS_KEY] });
      queryClient.invalidateQueries({ queryKey: [CREDIT_BALANCE_KEY] });
      queryClient.invalidateQueries({ queryKey: [ESIM_COMPATIBILITY_KEY] });
      queryClient.invalidateQueries({ queryKey: [ESIM_USAGE_KEY] });
      queryClient.invalidateQueries({ queryKey: [ESIM_USAGE_ALL_KEY] });
      setOrderResponse(order);
      // Reads the ref (set synchronously at the start of the checkout that
      // produced this order), not component state - state may have already
      // moved on by the time this resolves (e.g. a device-wallet payment
      // awaiting a passkey confirmation).
      const topupSelection = topupSelectionRef.current;
      setTopupSuccessInfo(
        topupSelection.applyAsTopup && topupSelection.compatibleTopUpEsimRef
          ? {
              fromLabel: formatPlanLabel(eSimItem) ?? 'the new plan',
              toLabel:   buildTopupEsimLabel(topupSelection.compatibleTopUpEsimRef),
            }
          : null,
      );
      setProcessingVariant(null);
      setShowSuccessModal(true);
      return;
    }
    if (isUserActionableManualReview(order.flaggedForManualReview, order.manualReviewReason)) {
      // Paid and tracked in Orders, so buying it again here would charge twice.
      if (isPaymentConfirmed(order.orderStatus)) void clearLastBrowsed();
      setFailedOrderInfo({
        orderStatus: order.orderStatus,
        referenceId: correlationId ?? order.orderId ?? null,
        manualReviewReason: order.manualReviewReason ?? null,
      });
      setShowManualReviewModal(true);
      return;
    }
    const msg =
      order.orderStatus === 'PAYMENT_FAILED' ? 'Payment failed. Please try again.'  :
      order.orderStatus === 'ABANDONED'       ? 'Order expired. Please try again.'   :
      'Order could not be completed. Please try again.';
    showMessage(msg, 'info');
  }, [queryClient, showMessage, eSimItem, buildTopupEsimLabel, onOrderCompleted]);

  // The order outlived the wait but may still complete, so point to Orders instead of reporting a failure.
  const showStillProcessing = useCallback((err: unknown): boolean => {
    if (!(err instanceof OrderPollTimeoutError)) return false;
    queryClient.invalidateQueries({ queryKey: [DEVICE_ORDERS_KEY] });
    queryClient.invalidateQueries({ queryKey: [CREDIT_BALANCE_KEY] });
    queryClient.invalidateQueries({ queryKey: [ESIM_COMPATIBILITY_KEY] });
    const isPaid = isPaymentConfirmed(err.lastStatus);
    // Paid, so the plan is bought even though the eSIM is not ready yet.
    if (isPaid) void clearLastBrowsed();
    setProcessingVariant(isPaid ? 'processing' : 'confirming');
    setShowSuccessModal(true);
    return true;
  }, [queryClient]);

  const resetHelioState = useCallback(() => {
    setHelioChargeToken(null);
    setPendingHelioOrder(null);
    setHelioCorrelationId(null);
  }, []);

  const handleHelioComplete = useCallback(async (finalOrder: OrderStatusResponse | null) => {
    resetHelioState();
    setIsCheckoutLoading(false);
    setLoadingMessage('');
    await handleOrderResult(finalOrder, helioCorrelationId);
  }, [resetHelioState, handleOrderResult, helioCorrelationId]);

  const handleBrowserPay = useCallback(async (url: string, cid: string | null) => {
    let polled = false;
    const doPoll = async () => {
      if (polled) return;
      polled = true;
      setIsCheckoutLoading(true);
      setLoadingMessage('Checking payment status...');
      try {
        const finalOrder = cid
          ? await pollOrderStatus(cid, { onUpdate: handlePollUpdate }).catch((err) => {
              if (err instanceof OrderPollTimeoutError) throw err;
              return null;
            })
          : null;
        setIsCheckoutLoading(false);
        setLoadingMessage('');
        await handleOrderResult(finalOrder, cid);
      } catch (err) {
        setIsCheckoutLoading(false);
        setLoadingMessage('');
        showStillProcessing(err);
      }
    };
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') { appStateSub.remove(); WebBrowser.dismissBrowser(); doPoll(); }
    });
    await WebBrowser.openBrowserAsync(url, { dismissButtonStyle: 'cancel' });
    appStateSub.remove();
    doPoll();
  }, [handleOrderResult, handlePollUpdate, showStillProcessing]);

  const handleDeviceWalletPayment = useCallback(async (
    userOperations: { to: string; data: string }[],
    correlationId: string,
    intent: CheckoutIntent,
  ) => {
    const sdk = kokio.sdk;
    const deviceWallet = sdk?.deviceWallet;
    const smartAccountClient = sdk?.smartAccountClient;
    // Nothing was sent, so the next Pay tap may cancel this order and start a fresh one.
    const untrack = async () => {
      await setSavedOrderPaymentStarted(correlationId, false);
      await removePendingOrder(correlationId);
      queryClient.invalidateQueries({ queryKey: [PENDING_ORDERS_KEY] });
    };
    if (!sdk || !deviceWallet || !smartAccountClient) {
      showMessage(WALLET_NOT_READY_MESSAGE, 'info');
      await untrack();
      return;
    }

    try {
      setIsCheckoutLoading(true);
      setLoadingMessage('Confirm the payment...');

      // Marked before the passkey prompt because signing and sending happen in one SDK call.
      await setSavedOrderPaymentStarted(correlationId, true);
      const hash = await sendDeviceWalletPayment(sdk, userOperations, intent);

      setLoadingMessage('Checking payment status...');

      const finalOrder = await waitForDeviceWalletOrder(correlationId, hash, handlePollUpdate);
      setIsCheckoutLoading(false);
      setLoadingMessage('');
      await handleOrderResult(finalOrder, correlationId);
    } catch (err) {
      setIsCheckoutLoading(false);
      setLoadingMessage('');
      if (isUserCancelledPasskeyError(err)) {
        logger.debug('DEVICE_WALLET_PAYMENT_CANCELLED_BY_USER');
        await untrack();
        return;
      }
      // Refused before signing, so nothing was sent.
      if (err instanceof DisallowedCallError) {
        await untrack();
        showMessage(err.message, 'error');
        return;
      }
      if (showStillProcessing(err)) return;
      logger.error('DEVICE_WALLET_PAYMENT_FAILED', { err });
      showMessage(formatOnChainError(err, 'Could not complete the payment.'), 'info');
    }
  }, [kokio.sdk, handlePollUpdate, handleOrderResult, showMessage, queryClient, showStillProcessing]);

  const handleCheckout = useCallback(async (override?: TopupSelection) => {
    const topupSelection = override ?? { applyAsTopup, compatibleTopUpEsimRef };
    topupSelectionRef.current = topupSelection;
    const request = buildOrderRequest(topupSelection);

    setIsCheckoutLoading(true);
    setLoadingMessage(needsIdentityCheck() ? `Confirm with ${PASSKEY_LABEL}...` : 'Preparing payment...');
    orderCorrelationRef.current = null;

    try {
      const result = await createOrderMutation.mutateAsync({ request, eSimItem });

      if (result.kind === 'terminal') {
        setIsCheckoutLoading(false);
        setLoadingMessage('');
        await handleOrderResult(result.order, result.correlationId);
        return;
      }

      setIsCheckoutLoading(false);
      setLoadingMessage('');

      if (result.kind === 'awaiting_device_wallet_payment') {
        await handleDeviceWalletPayment(result.userOperations, result.correlationId, {
          kind: 'checkout',
          orderId: result.orderId,
          asset: request.asset,
          priceUSDCents: shownPriceCents,
        });
        return;
      }

      // awaiting_crypto_payment
      if (
        //@ts-expect-error EXTERNAL_WALLET has been intentionally disabled for now
        selectedPaymentMethod === RADIO_KEYS.EXTERNAL_WALLET
      ) {
        setPendingHelioOrder({
          orderId:              result.orderId,
          moonpayChargeId:      result.moonpayChargeId,
          moonpayPaymentPageUrl: result.moonpayPaymentPageUrl,
        });
        setHelioCorrelationId(result.correlationId);
        setHelioChargeToken(result.moonpayChargeId);
      } else {
        // EXTERNAL_WALLET_BROWSER and the device-wallet path share this browser
        // fallback — both resolve to the same CRYPTO response shape.
        // TODO: Revisit once the backend distinguishes direct transfers from processor payments.
        handleBrowserPay(result.moonpayPaymentPageUrl, result.correlationId);
      }
    } catch (err) {
      logger.error('CHECKOUT_FAILED', { err });
      if (err instanceof StripeCancelledError) {
        setIsCheckoutLoading(false);
        setLoadingMessage('');
        return;
      }
      if (err instanceof StripeSheetError) {
        showMessage(err.message, 'info');
        setIsCheckoutLoading(false);
        setLoadingMessage('');
        return;
      }
      if (showStillProcessing(err)) {
        setIsCheckoutLoading(false);
        setLoadingMessage('');
        return;
      }
      const errorCode = err instanceof OrderCreationError ? err.code : null;
      if (errorCode && MAPPED_ORDER_ERROR_CODES.has(errorCode)) {
        const message = resolveBffErrorMessage(errorCode);
        showMessage(message, 'info');
        if (errorCode === 'STORE_CREDIT_INSUFFICIENT') {
          refetchCredit();
          refreshPreview();
        } else if (CODE_ERROR_CODES.has(errorCode)) {
          onCodeRejected(message);
        }
      } else if (
        err instanceof OrderCreationError &&
        (errorCode === 'WALLET_DEPLOYMENT_IN_PROGRESS' || /wallet deployment is in progress/i.test(err.message))
      ) {
        // By design, every payment method, including fiat, is blocked while this device's wallet is DEPLOYING to avoid a race between order fulfilment and deployment completing.
        showMessage(
          "The Kokio wallet is still being set up. This can take a few minutes, please try again shortly.",
          'info',
        );
      } else {
        showMessage(formatBffError(err), 'info');
      }
      setIsCheckoutLoading(false);
      setLoadingMessage('');
    }
  }, [
    selectedPaymentMethod, eSimItem, applyAsTopup, compatibleTopUpEsimRef, buildOrderRequest,
    createOrderMutation, handleOrderResult, handleBrowserPay, showMessage,
    handleDeviceWalletPayment, refetchCredit, refreshPreview, onCodeRejected, showStillProcessing,
    shownPriceCents,
  ]);

  const handleInstallESIM = useCallback(() => {
    setShowSuccessModal(false);
    closeShopScreens();
    router.push({
      pathname: "/(tabs)/installation",
      params: {
        orderId:              orderResponse?.orderId || "",
        qrcode:               orderResponse?.installationDetails?.qrcode || "",
        appleInstallationUrl: orderResponse?.installationDetails?.appleInstallationUrl || "",
        iccid:                orderResponse?.iccid || "",
      },
    });
  }, [orderResponse]);

  const handleGoToOrders = useCallback(() => {
    setShowSuccessModal(false);
    closeShopScreens();
    router.navigate({
      pathname: "/(tabs)/orders",
      // Empty when there is no finished order, which also clears an earlier target.
      params: { expandOrderId: orderResponse?.orderId ?? "" },
    });
  }, [orderResponse]);

  return {
    handleCheckout,
    isCheckoutLoading,
    setIsCheckoutLoading,
    loadingMessage,
    setLoadingMessage,
    showSuccessModal,
    topupSuccessInfo,
    processingVariant,
    handleInstallESIM,
    handleGoToOrders,
    showManualReviewModal,
    failedOrderInfo,
    dismissManualReview: () => setShowManualReviewModal(false),
    helioChargeToken,
    helioCorrelationId,
    pendingHelioOrder,
    handleHelioComplete,
    resetHelioState,
  };
}
