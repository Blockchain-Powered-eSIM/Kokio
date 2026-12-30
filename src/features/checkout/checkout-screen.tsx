import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Platform, Pressable, Text, TouchableOpacity } from "react-native";
import { KokioLoader } from "@/components/kokio-loader";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { RadioButtonProps, RadioGroup } from "react-native-radio-buttons-group";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import * as WebBrowser from "expo-web-browser";
import { MoonpayCommerceProvider } from "@heliofi/checkout-react-native";

import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useKokio } from "@/hooks/use-kokio";
import { useIsShortWindow } from "@/hooks/use-is-short-window";
import { useContentWidth } from "@/hooks/use-content-width";
import { useCreditBalance, heldCreditCents } from "@/features/referral/hooks/use-credit-history";
import { ThemedText } from "@/components/themed-text";
import { BottomActionBar } from "@/components/ui/bottom-action-bar";
import { Button } from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import { Esim } from "@/components/ui/esim-item";
import { TokenPickerSheet } from "@/features/wallet/components/token-picker-sheet";
import { saveLastBrowsed } from "@/features/shop/last-browsed";
import type { CataloguePlan } from "@/lib/api/bff/catalogue";
import type { CreateOrderRequest } from "@/lib/api/bff/order";
import { formatBffError } from "@/lib/api/bff/client";
import { RADIO_KEYS } from "@/lib/constants/app";
import { FIAT_MINIMUM_CENTS } from "@/lib/constants/checkout";
import { logger } from "@/lib/logger";
import { createStyles, PAYMENT_ROW_INSET } from "./checkout-styles";
import { getEsimOrderPayload } from "./esim-order";
import { parseCheckoutPlan, planSpeedInfo } from "./checkout-plan";
import { createRadioButtons } from "./payment-options";
import { useOrderPreview } from "./hooks/use-order-preview";
import { usePromoCode } from "./hooks/use-promo-code";
import { usePaymentMethod } from "./hooks/use-payment-method";
import { useTopupSelection } from "./hooks/use-topup-selection";
import type { TopupSelection } from "./hooks/use-topup-selection";
import { useCheckoutSubmit } from "./hooks/use-checkout-submit";
import { releaseSavedOrderHolds } from "./order-submitter";
import UseCreditBalanceToggle from "./components/credit-balance-toggle";
import OrderFailureModal from "./components/order-failure-modal";
import CheckoutSuccessModal from "./components/checkout-success-modal";
import WalletSetupModal from "./components/wallet-setup-modal";
import { EsimTopupPickerSheet } from "./components/esim-topup-picker-sheet";
import { ApplyTopupConfirmModal } from "./components/apply-topup-confirm-modal";
import { ExternalWalletCheckout } from "./components/external-wallet-checkout";
import { PromoCodeSection } from "./components/promo-code-section";
import { PriceBreakdown } from "./components/price-breakdown";
import { TopupSection } from "./components/topup-section";

const toApiPaymentMethod = (selected: string | undefined): CreateOrderRequest['paymentMethod'] =>
  selected === RADIO_KEYS.E_SIM_WALLET
    ? 'DEVICE_WALLET'
    : (selected === RADIO_KEYS.CREDIT_CARD || selected === RADIO_KEYS.APPLE_PAY)
      ? 'FIAT'
      : 'CRYPTO';

const Checkout = () => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const bg = colors.background;
  const contentWidth = useContentWidth();
  const isShortWindow = useIsShortWindow();
  const headerHeight = useHeaderHeight();
  const { item } = useLocalSearchParams();
  // Checkout is only reachable from a plan's Buy button, which always sends a valid plan.
  const eSimItem = parseCheckoutPlan(item) as Esim;

  useEffect(() => {
    // Every Buy button passes the catalogue plan itself, typed here as the looser Esim.
    if (eSimItem) void saveLastBrowsed({ kind: "plan", plan: eSimItem as unknown as CataloguePlan });
  }, [eSimItem]);

  const [isESimEnabled, setIsESimEnabled] = useState<boolean>(false);
  const [useStoreCredit, setUseStoreCredit] = useState<boolean>(false);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const markOrderCompleted = useCallback(() => setOrderCompleted(true), []);

  const promo   = usePromoCode();
  // Refs are pulled out on their own so the lint rule does not treat every
  // other field of the result as a ref read during render.
  const { deviceWalletTokenSheetRef, ...payment } = usePaymentMethod();
  const { topupPickerSheetRef, ...topup } = useTopupSelection(eSimItem?.catalogueId, orderCompleted);
  const { selectedPaymentMethod, deviceWalletAsset } = payment;
  const { applyAsTopup, compatibleTopUpEsimRef, buildTopupEsimLabel } = topup;

  const paymentRowStyle = [styles.buttonStyle, { width: contentWidth - PAYMENT_ROW_INSET }];
  const radioButtons: RadioButtonProps[] = createRadioButtons(
    selectedPaymentMethod,
    paymentRowStyle,
    colors,
    deviceWalletAsset,
    payment.openDeviceWalletTokenPicker,
  );
  const selectedRadioButton = radioButtons.find((button) => button.id === selectedPaymentMethod);
  const showAllPaymentMethods = !selectedPaymentMethod || payment.isPaymentMethodExpanded;

  const { data: creditBalance, isLoading: isCreditLoading, refetch: refetchCredit } = useCreditBalance({ fresh: true });
  const availableCreditCents = creditBalance?.availableCents ?? 0;
  const heldCreditCentsValue = creditBalance ? heldCreditCents(creditBalance) : 0;
  const storeCreditActive    = useStoreCredit && availableCreditCents > 0;

  const appliedCode = promo.appliedCode;
  const isPreviewInPlay = !!selectedPaymentMethod && (!!appliedCode || storeCreditActive);

  const buildOrderRequest = useCallback(
    (selection: TopupSelection): CreateOrderRequest => {
      const paymentMethod = toApiPaymentMethod(selectedPaymentMethod);
      return {
        ...getEsimOrderPayload({
          eSimItem, appliedCode, useStoreCredit: storeCreditActive,
          applyAsTopup: selection.applyAsTopup,
          compatibleTopUpEsimRef: selection.compatibleTopUpEsimRef,
        }),
        paymentMethod,
        ...(paymentMethod === 'DEVICE_WALLET' ? { asset: deviceWalletAsset } : {}),
      };
    },
    [selectedPaymentMethod, eSimItem, appliedCode, storeCreditActive, deviceWalletAsset],
  );

  const previewRequest = useMemo(
    () => (isPreviewInPlay ? buildOrderRequest({ applyAsTopup, compatibleTopUpEsimRef }) : null),
    [isPreviewInPlay, buildOrderRequest, applyAsTopup, compatibleTopUpEsimRef],
  );
  const {
    pricing: quote, error: previewError, isLoading: isPreviewLoading, refresh: refreshPreview,
  } = useOrderPreview(previewRequest);

  // An unpaid order may still hold the code or credit, so the price would show them as used.
  // Runs again when the order details change, since paying would replace that order anyway.
  useEffect(() => {
    releaseSavedOrderHolds().then((released) => {
      if (!released) return;
      refetchCredit();
      refreshPreview();
    });
  }, [previewRequest, refetchCredit, refreshPreview]);

  // The backend refuses orders while the wallet is being set up, so price again once it's ready.
  const { kokio } = useKokio();
  const wasWalletDeploying = useRef(kokio.isWalletDeploying);
  useEffect(() => {
    if (wasWalletDeploying.current && !kokio.isWalletDeploying) refreshPreview();
    wasWalletDeploying.current = kokio.isWalletDeploying;
  }, [kokio.isWalletDeploying, refreshPreview]);

  const quoteInPlay = isPreviewInPlay ? quote : undefined;
  const shownPriceCents = isPreviewInPlay
    ? quoteInPlay?.railAmountCents
    : Math.round(eSimItem.actualSellingPrice * 100);

  const submit = useCheckoutSubmit({
    eSimItem,
    selectedPaymentMethod,
    applyAsTopup,
    compatibleTopUpEsimRef,
    buildOrderRequest,
    buildTopupEsimLabel,
    onOrderCompleted: markOrderCompleted,
    onCodeRejected: promo.rejectCode,
    refetchCredit,
    refreshPreview,
    shownPriceCents,
  });
  const { handleCheckout, isCheckoutLoading } = submit;

  // When the daily limit resets. The speeds themselves are in the header's plan details.
  const planInfo = planSpeedInfo(eSimItem).note;
  // Falls back to the list price only while the preview loads; the Pay label shows "..." then.
  const payableUsd = shownPriceCents !== undefined ? shownPriceCents / 100 : eSimItem.actualSellingPrice;
  const payLabel: string | number = quoteInPlay
    ? payableUsd.toFixed(2)
    : isPreviewInPlay
      ? '...'
      : eSimItem.actualSellingPrice;
  const isFiatFloorViolated =
    !!quoteInPlay &&
    toApiPaymentMethod(selectedPaymentMethod) === 'FIAT' &&
    quoteInPlay.railAmountCents > 0 &&
    quoteInPlay.railAmountCents < FIAT_MINIMUM_CENTS;
  // The backend lowers credit on card payments so the card pays at least the minimum. Without the
  // other checks, credit held by an unpaid order would also show this message.
  const wasCreditTrimmed =
    !!quoteInPlay &&
    storeCreditActive &&
    toApiPaymentMethod(selectedPaymentMethod) === 'FIAT' &&
    quoteInPlay.railAmountCents === FIAT_MINIMUM_CENTS &&
    quoteInPlay.creditAppliedCents <
      Math.min(availableCreditCents, quoteInPlay.listPriceCents - quoteInPlay.codeDiscountCents);
  const previewErrorMessage = isPreviewInPlay && previewError ? formatBffError(previewError) : '';

  const deviceWalletCharge = payableUsd;
  const deviceWalletBalance = payment.deviceWalletBalance;
  const deviceWalletBalanceNumber = deviceWalletBalance === undefined ? NaN : parseFloat(deviceWalletBalance);
  const isDeviceWalletSelected = selectedPaymentMethod === RADIO_KEYS.E_SIM_WALLET;
  const hasDeviceWalletFunds =
    Number.isFinite(deviceWalletBalanceNumber) && deviceWalletBalanceNumber >= deviceWalletCharge;
  const isDeviceWalletShort =
    isDeviceWalletSelected && Number.isFinite(deviceWalletBalanceNumber) && !hasDeviceWalletFunds;

  const canCheckout = useMemo(
    () =>
      isESimEnabled &&
      !isCheckoutLoading &&
      !!selectedPaymentMethod &&
      (!isDeviceWalletSelected || hasDeviceWalletFunds) &&
      (!isPreviewInPlay || (!!quote && !isPreviewLoading && !previewError && !isFiatFloorViolated)),
    [
      isESimEnabled, isCheckoutLoading, selectedPaymentMethod, isDeviceWalletSelected, hasDeviceWalletFunds,
      isPreviewInPlay, quote, isPreviewLoading, previewError, isFiatFloorViolated,
    ],
  );

  const { setShowTopupConfirm, clearSelection } = topup;
  const handleCheckoutPress = useCallback(() => {
    if (applyAsTopup && compatibleTopUpEsimRef) {
      setShowTopupConfirm(true);
      return;
    }
    handleCheckout();
  }, [applyAsTopup, compatibleTopUpEsimRef, handleCheckout, setShowTopupConfirm]);

  const confirmTopupAndCheckout = useCallback(() => {
    setShowTopupConfirm(false);
    handleCheckout();
  }, [handleCheckout, setShowTopupConfirm]);

  const buyNewInsteadOfTopup = useCallback(() => {
    setShowTopupConfirm(false);
    clearSelection();
    handleCheckout({ applyAsTopup: false });
  }, [handleCheckout, setShowTopupConfirm, clearSelection]);

  const actionBar = (
    // In the scroll, the bar cancels the scroll's own side padding so it lines up as when pinned.
    <BottomActionBar style={isShortWindow && styles.inlineActionBar}>
      <UseCreditBalanceToggle
        value={storeCreditActive}
        onValueChange={setUseStoreCredit}
        availableCents={availableCreditCents}
        heldCents={heldCreditCentsValue}
        loading={isCreditLoading}
      />
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
        <Checkbox onChange={setIsESimEnabled} checked={isESimEnabled} />
        <Text style={{ color: colors.pageMutedForeground, marginLeft: 8, flex: 1 }}>
          I confirm my device is eSIM compatible and network-enabled.
        </Text>
        <TouchableOpacity
          onPress={async () => {
            try {
              await WebBrowser.openBrowserAsync(
                "https://kokio.app/blogs/esim-guide-for-travellers-2026#does-your-phone-support-esim",
              );
            } catch (error) {
              logger.error('BROWSER_OPEN_FAILED', { error });
            }
          }}
          hitSlop={8}
          style={{ marginLeft: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Learn more about eSIM compatibility"
        >
          <Ionicons name="bulb-outline" size={19} color={colors.primary} />
        </TouchableOpacity>
      </View>
      <Button variant="commit" onPress={handleCheckoutPress} disabled={!canCheckout}>
        {`Pay ${payLabel} USD`}
      </Button>
    </BottomActionBar>
  );

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <KeyboardAwareScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollContentContainer}
        keyboardShouldPersistTaps="always"
        enableOnAndroid={true}
        enableAutomaticScroll={true}
        extraScrollHeight={Platform.OS === "ios" ? 20 : 0}
        showsVerticalScrollIndicator={false}
      >
        {planInfo ? (
          <View style={[styles.noticeContainer, { marginTop: 16 }]}>
            <Ionicons name="information-circle-outline" size={14} color={colors.pageMutedForeground} />
            <ThemedText lightColor={colors.text} darkColor={colors.mutedForeground} style={styles.noticeText}>
              {planInfo}
            </ThemedText>
          </View>
        ) : null}

        <View style={{ marginTop: 16 }}>
          <ThemedText>Payment Method</ThemedText>
          {showAllPaymentMethods ? (
            <View style={{ flexDirection: "row", marginTop: 12 }}>
              <RadioGroup
                radioButtons={radioButtons}
                onPress={payment.selectPaymentMethod}
                selectedId={selectedPaymentMethod}
                containerStyle={styles.containerStyle}
              />
            </View>
          ) : (
            // The whole row opens the list. Not one accessible element, so screen readers still reach the token and arrow buttons.
            <Pressable
              onPress={payment.expandPaymentMethods}
              accessible={false}
              style={[paymentRowStyle, styles.selectedPaymentRow, { borderColor: colors.ctaBackground }]}
            >
              <Ionicons name="checkmark-circle" size={20} color={colors.primary} style={{ marginRight: 8 }} />
              <View style={{ flex: 1, flexShrink: 1 }}>{selectedRadioButton?.label}</View>
              <TouchableOpacity
                onPress={payment.expandPaymentMethods}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Change payment method"
                style={[styles.changePaymentMethodButton, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="chevron-down" size={16} color={colors.primaryForeground} />
              </TouchableOpacity>
            </Pressable>
          )}
        </View>

        {selectedPaymentMethod === RADIO_KEYS.EXTERNAL_WALLET_BROWSER && (
          <View style={styles.noticeContainer}>
            <Ionicons name="information-circle-outline" size={14} color={colors.pageMutedForeground} />
            <ThemedText
              lightColor={colors.text}
              darkColor={colors.mutedForeground}
              style={styles.noticeText}
            >
              Select a network, pay by any wallet and keep a little extra for network fees, payable in the same token
            </ThemedText>
          </View>
        )}

        {isDeviceWalletShort && (
          <View style={styles.discountErrorContainer}>
            <ThemedText style={styles.discountErrorText}>
              {`Not enough ${deviceWalletAsset} in Kokio Wallet to cover this order.`}
            </ThemedText>
          </View>
        )}

        <PromoCodeSection
          discountCode={promo.discountCode}
          isDiscountApplied={promo.isDiscountApplied}
          isCouponLoading={promo.isCouponLoading}
          coupon={promo.coupon}
          couponError={promo.couponError}
          discountError={promo.discountError}
          quoteInPlay={quoteInPlay}
          onChangeCode={promo.changeCode}
          onPaste={promo.paste}
          onApply={promo.apply}
          onRemove={promo.remove}
        />

        {isPreviewInPlay && (
          <PriceBreakdown
            isLoading={isPreviewLoading}
            errorMessage={previewErrorMessage}
            quote={quoteInPlay}
            wasCreditTrimmed={wasCreditTrimmed}
            isFiatFloorViolated={isFiatFloorViolated}
          />
        )}

        <TopupSection
          isChecking={topup.isCheckingTopup}
          isCompatible={topup.isTopupCompatible}
          buildTopupEsimLabel={buildTopupEsimLabel}
          applyAsTopup={applyAsTopup}
          compatibleTopUpEsimRef={compatibleTopUpEsimRef}
          selectedTopupDoc={topup.selectedTopupDoc}
          onOpenPicker={topup.openPicker}
        />
        {isShortWindow && actionBar}
      </KeyboardAwareScrollView>

      {!isShortWindow && actionBar}

      {isCheckoutLoading && !!submit.loadingMessage && (
        // The overlay starts below the tall checkout header. Padding its bottom by the header's height
        // puts the spinner in the middle of the whole screen rather than the middle of the area under the header.
        <View style={[styles.loadingOverlay, { paddingBottom: headerHeight }]}>
          {/* No ground shadow: it would be lost on the dark overlay. */}
          <KokioLoader size={96} shadowColor="transparent" accessibilityLabel={submit.loadingMessage} />
          <Text style={styles.loadingText}>{submit.loadingMessage}</Text>
        </View>
      )}

      <CheckoutSuccessModal
        visible={submit.showSuccessModal}
        loading={isCheckoutLoading}
        variant={submit.processingVariant ?? (submit.topupSuccessInfo ? "topup" : "install")}
        onInstallESIM={submit.handleInstallESIM}
        onDone={submit.handleGoToOrders}
        topupFromLabel={submit.topupSuccessInfo?.fromLabel}
        topupToLabel={submit.topupSuccessInfo?.toLabel}
      />

      <OrderFailureModal
        visible={submit.showManualReviewModal}
        orderStatus={submit.failedOrderInfo?.orderStatus ?? ''}
        referenceId={submit.failedOrderInfo?.referenceId ?? null}
        manualReviewReason={submit.failedOrderInfo?.manualReviewReason}
        onDismiss={submit.dismissManualReview}
      />

      <WalletSetupModal
        visible={payment.showWalletSetupModal}
        onClose={payment.closeWalletSetup}
        onContinue={payment.continueWalletSetup}
      />

      <TokenPickerSheet
        ref={deviceWalletTokenSheetRef}
        tokens={payment.deviceWalletPickerTokens}
        selectedId={payment.deviceWalletTokenId}
        onSelect={payment.selectDeviceWalletAsset}
      />

      <EsimTopupPickerSheet
        ref={topupPickerSheetRef}
        items={topup.topupPickerItems}
        selectedEsimRef={applyAsTopup ? compatibleTopUpEsimRef : undefined}
        onSelect={topup.selectEsim}
        onBuyNew={topup.buyNew}
      />

      <ApplyTopupConfirmModal
        visible={topup.showTopupConfirm}
        esimLabel={compatibleTopUpEsimRef ? buildTopupEsimLabel(compatibleTopUpEsimRef) : "the eSIM"}
        onConfirm={confirmTopupAndCheckout}
        onBuyNew={buyNewInsteadOfTopup}
        onCancel={() => setShowTopupConfirm(false)}
      />

      {submit.helioChargeToken && (
        <MoonpayCommerceProvider
          chargeToken={submit.helioChargeToken}
          network={__DEV__ ? "test" : "main"}
          theme="dark"
        >
          <ExternalWalletCheckout
            correlationId={submit.helioCorrelationId}
            setIsCheckoutLoading={submit.setIsCheckoutLoading}
            setLoadingMessage={submit.setLoadingMessage}
            onComplete={submit.handleHelioComplete}
            onSdkDismiss={submit.resetHelioState}
          />
        </MoonpayCommerceProvider>
      )}
    </View>
  );
};

export default Checkout;
