import { Pressable, Platform, ActivityIndicator, KeyboardAvoidingView, ScrollView, Keyboard } from 'react-native'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import BottomSheet from '@gorhom/bottom-sheet'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { BottomActionBar } from '@/components/ui/bottom-action-bar'
import { router, useLocalSearchParams } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useQueryClient } from '@tanstack/react-query'
import { isAddress, parseUnits, formatUnits, type Address } from 'viem';
import { useToast } from '@/providers/toast-context'
import { useColors } from "@/hooks/use-colors";
import { type Contact } from './hooks/use-contacts';
import { TokenPickerSheet } from '@/features/wallet/components/token-picker-sheet';
import { useWalletTokens, isZeroBalance, tokenId, type WalletToken } from '@/features/wallet/hooks/use-wallet-tokens';
import { useCustomTokens } from '@/features/wallet/hooks/use-custom-tokens';
import { gasEstimateQuery, useGasEstimate, formatFeeEth } from '@/features/wallet/hooks/use-gas-estimate';
import { useSendRecipient } from './hooks/use-send-recipient';
import { buildTransferCall } from '@/features/wallet/wallet-transfer-call';
import { useKokio } from '@/hooks/use-kokio';
import { logger } from '@/lib/logger';
import { isUserCancelledPasskeyError } from '@/lib/chain/format-on-chain-error';
import { sendAndConfirmUserOperation } from '@/lib/chain/send-user-operation';
import { appendWalletActivityEntry, type WalletActivityEntry } from '@/features/wallet/wallet-activity';
import { walletActivityEntryToDisplayItem } from '@/features/wallet/wallet-activity-display';
import { TRANSACTION_FROM_SEND } from '@/lib/constants/routes';
import type { ContactTransaction } from './contact-history';
import { WALLET_ACTIVITY_KEY } from '@/lib/query-keys';
import { contactKey } from '@/lib/storage/keys';
import { WALLET_NOT_READY_MESSAGE } from '@/lib/constants/wallet';
import { SendRecipientSection } from './components/send-recipient-section';
import { SendAmountSection } from './components/send-amount-section';
import { SendReview } from './components/send-review';

// Balances are zero-padded by the token hook; strip padding so the value
// passes the decimals check.
const normalizeAmount = (value: string) =>
  value.includes('.') ? value.replace(/0+$/, '').replace(/\.$/, '') : value;

const SendToContact = () => {
  const colors = useColors();
  const { kokio } = useKokio();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string; alias?: string; scannedAddress?: string }>();
  const to = useSendRecipient(params);
  const { activeContact, isRawAddressMode, trimmedAddress, isRecipientValid, previewRecipient } = to;
  const [amount, setAmount] = useState("0");
  const [isLoading, setIsLoading] = useState(false);
  const [isMaxLoading, setIsMaxLoading] = useState(false);
  const [pickedId, setPickedId] = useState<string | undefined>();
  const tokenSheetRef = useRef<BottomSheet>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const headerHeight = useHeaderHeight();
  const { showMessage } = useToast();

  const { tokens: customTokens } = useCustomTokens();
  const { tokens, isLoading: isTokensLoading } = useWalletTokens(kokio.deviceWalletAddress, customTokens);
  // Only tokens whose balance actually resolved can be picked - one that
  // failed to read (amount undefined) can't be validated against a balance,
  // so offering it would let a send attempt through with no real check.
  // A zero balance is excluded too - there's nothing to send.
  const sendableTokens = tokens.filter((t) => t.amount !== undefined && !isZeroBalance(t));
  // Set once and then kept, so a balance refresh never swaps the token under a typed amount.
  if (pickedId === undefined && sendableTokens.length > 0) {
    setPickedId(tokenId(sendableTokens[0]));
  }
  const selectedToken: WalletToken | undefined = tokens.find((t) => tokenId(t) === pickedId);
  const selectedSymbol = selectedToken?.symbol ?? '';
  // By id, not symbol: a custom token may also be called ETH.
  const isEthSelected = selectedToken !== undefined && tokenId(selectedToken) === 'ETH';
  const isBalanceLoading = isTokensLoading;
  const balance = selectedToken?.amount;

  const trimmedAmount = amount.trim();
  // Restrict fractional digits to the token's real decimals so nothing gets
  // silently rounded by parseUnits - block instead of guessing.
  const amountFormatValid = selectedToken
    ? new RegExp(`^\\d+(\\.\\d{1,${selectedToken.decimals}})?$`).test(trimmedAmount)
    : /^\d+(\.\d+)?$/.test(trimmedAmount);
  const parsedAmount = Number(trimmedAmount);
  const isAmountValid = amountFormatValid && Number.isFinite(parsedAmount) && parsedAmount > 0;

  // `balance` is `undefined` while loading or on error - never treated as 0
  // (would falsely block every send) or unlimited (would allow overdraft).
  const isBalanceKnown = balance !== undefined;
  const exceedsBalance = isBalanceKnown && isAmountValid && parsedAmount > parseFloat(balance as string);

  // Debounced so a gas estimate (a real bundler + paymaster round trip) isn't
  // fired on every keystroke.
  const [debouncedAmount, setDebouncedAmount] = useState(trimmedAmount);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedAmount(trimmedAmount), 500);
    return () => clearTimeout(timer);
  }, [trimmedAmount]);

  const previewCall = useMemo(() => {
    if (!selectedToken || !previewRecipient) return undefined;
    const formatValid = new RegExp(`^\\d+(\\.\\d{1,${selectedToken.decimals}})?$`).test(debouncedAmount);
    const parsed = Number(debouncedAmount);
    if (!formatValid || !Number.isFinite(parsed) || parsed <= 0) return undefined;
    try {
      return buildTransferCall(selectedToken, previewRecipient, parseUnits(debouncedAmount, selectedToken.decimals));
    } catch {
      return undefined;
    }
  }, [selectedToken, previewRecipient, debouncedAmount]);

  const { data: gasEstimate, isLoading: isGasEstimateLoading, isError: isGasEstimateError } = useGasEstimate(previewCall);

  // Gas (when not sponsored) is always paid from the account's own ETH,
  // regardless of which token is being sent - so it's checked against the
  // ETH balance, not the sent token's balance.
  const ethToken = tokens.find((t) => tokenId(t) === 'ETH');
  const needsOwnFee = gasEstimate && !gasEstimate.isSponsored ? gasEstimate.feeWei : undefined;
  const nativeNeededWei = needsOwnFee !== undefined
    ? needsOwnFee + (isEthSelected && isAmountValid ? parseUnits(trimmedAmount, 18) : 0n)
    : undefined;
  const insufficientForGas = !!(
    nativeNeededWei !== undefined &&
    ethToken?.amount !== undefined &&
    nativeNeededWei > parseUnits(ethToken.amount, 18)
  );

  // An ETH send pays its own gas out of the same balance, so "max" for ETH
  // can't just be the full balance - it needs a known, non-sponsored fee to
  // hold back first. For any other token, gas is a separate ETH cost that
  // doesn't reduce how much of THIS token can be sent.
  // Nothing can be edited while a send or the fee for Max is in progress.
  const isBusy = isLoading || isMaxLoading;
  const maxDisabled =
    isBusy || isBalanceLoading || !selectedToken || !isBalanceKnown || (isEthSelected && !previewRecipient);

  const handleMaxPress = async () => {
    if (balance === undefined || !selectedToken) return;
    if (!isEthSelected) {
      setAmount(normalizeAmount(balance));
      return;
    }
    if (!previewRecipient) return;
    setIsMaxLoading(true);
    try {
      // The fee of a plain transfer doesn't meaningfully depend on the amount, so 1 wei stands in for it.
      const { isSponsored, feeWei = 0n } = await queryClient.fetchQuery(
        gasEstimateQuery(kokio.sdk?.smartAccountClient, buildTransferCall(selectedToken, previewRecipient, 1n)),
      );
      const balanceWei = parseUnits(balance, 18);
      const reservedWei = isSponsored ? 0n : feeWei;
      setAmount(normalizeAmount(formatUnits(balanceWei > reservedWei ? balanceWei - reservedWei : 0n, 18)));
    } catch {
      showMessage("Couldn't estimate the network fee. Please try again.", "error");
    } finally {
      setIsMaxLoading(false);
    }
  };

  const canSend = !isBusy && isRecipientValid && isAmountValid && isBalanceKnown && !exceedsBalance && !!selectedToken && !insufficientForGas;

  const networkFeeLabel = !previewCall
    ? '—'
    : isGasEstimateLoading
      ? 'Estimating…'
      : isGasEstimateError
        ? 'Unavailable'
        : gasEstimate?.isSponsored
          ? 'Sponsored - free'
          : gasEstimate?.feeWei !== undefined
            ? `~${formatFeeEth(gasEstimate.feeWei)} ETH`
            : '—';

  // The fee is only foldable into "Total" when it's paid in the same
  // currency being sent (a native ETH send) - otherwise it's a separate ETH
  // cost shown on its own row, not added to a USDC/custom-token amount.
  const totalLabel = gasEstimate && !gasEstimate.isSponsored && gasEstimate.feeWei !== undefined && isEthSelected
    ? `${formatFeeEth((isAmountValid ? parseUnits(trimmedAmount, 18) : 0n) + gasEstimate.feeWei)} ${selectedSymbol}`
    : `${trimmedAmount || '0'} ${selectedSymbol}`;

  // Starting value is "0" so the field never shows blank, but a controlled
  // TextInput just appends - typing "1" on top of "0" produces the full
  // string "01", not "1". Strip a leading zero immediately followed by
  // another digit, same as a normal numeric field - "0.5" is left alone
  // since the zero there is required syntax, not a stray prefix.
  const handleAmountChange = (text: string) => {
    setAmount(text.replace(/^0+(?=\d)/, ''));
  };

  // The amount is the last thing in the list, which shrinks once the keyboard is up.
  const isAmountFocusedRef = useRef(false);
  const handleAmountFocus = (focused: boolean) => {
    isAmountFocusedRef.current = focused;
    if (focused && Keyboard.isVisible()) scrollRef.current?.scrollToEnd({ animated: true });
  };
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      if (isAmountFocusedRef.current) scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => shown.remove();
  }, []);

  const handleSend = async () => {
    if (isLoading) return;

    // Resolve the destination for whichever mode is active. Contact and
    // raw-address modes are mutually exclusive in UI state (see
    // use-send-recipient.ts), so exactly one of these paths supplies
    // `recipient`.
    let recipient: Address;
    let contactForLog: Contact | undefined;

    if (isRawAddressMode) {
      if (!isAddress(trimmedAddress)) {
        showMessage("Enter a valid wallet address", "error");
        return;
      }
      recipient = trimmedAddress as Address;
    } else {
      if (!activeContact) {
        showMessage("Pick a contact to send to", "error");
        return;
      }

      const contactJson = await AsyncStorage.getItem(contactKey(activeContact.id));
      const contact: Contact | null = contactJson ? JSON.parse(contactJson) : null;

      if (!contact || !contact.walletAddress || !isAddress(contact.walletAddress)) {
        showMessage("This contact doesn't have a valid wallet address on file", "error");
        return;
      }

      contactForLog = contact;
      recipient = contact.walletAddress as Address;
    }

    if (!amountFormatValid || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showMessage("Enter a valid amount", "error");
      return;
    }

    if (!isBalanceKnown) {
      showMessage("Balance unavailable right now - try again in a moment", "error");
      return;
    }

    if (parsedAmount > parseFloat(balance as string)) {
      showMessage("Amount exceeds your available balance", "error");
      return;
    }

    if (!selectedToken) {
      showMessage("Token details unavailable right now - try again in a moment", "error");
      return;
    }

    if (insufficientForGas) {
      showMessage("Not enough ETH to cover the network fee", "error");
      return;
    }

    const sdk = kokio.sdk;
    if (!sdk?.deviceWallet || !sdk.smartAccountClient) {
      showMessage(WALLET_NOT_READY_MESSAGE, "error");
      return;
    }

    setIsLoading(true);
    try {
      const amountInSmallestUnit = parseUnits(trimmedAmount, selectedToken.decimals);
      const call = buildTransferCall(selectedToken, recipient, amountInSmallestUnit);

      // Throws if the transfer reverted, so everything below only runs for a confirmed send.
      const { transactionHash: txHash } = await sendAndConfirmUserOperation(sdk, [call], {
        kind: 'send',
        token: selectedToken.address,
        recipient,
        amount: amountInSmallestUnit,
      });
      const displayAmount = `${trimmedAmount} ${selectedToken.symbol}`;

      const entry: Omit<WalletActivityEntry, 'id'> = {
        type: 'SENT',
        timestamp: Date.now(),
        txHash,
        amount: amountInSmallestUnit.toString(),
        decimals: selectedToken.decimals,
        symbol: selectedToken.symbol,
        counterparty: recipient,
        label: activeContact?.alias,
      };

      if (kokio.deviceUID) {
        appendWalletActivityEntry(kokio.deviceUID, entry)
          .then(() => queryClient.invalidateQueries({ queryKey: [WALLET_ACTIVITY_KEY, kokio.deviceUID] }))
          .catch((err) => logger.error('WALLET_ACTIVITY_LOG_FAILED', { err }));
      }

      if (contactForLog && activeContact) {
        const newTransaction: ContactTransaction = {
          id: txHash,
          dateTime: new Date(entry.timestamp).toISOString(),
          tokenAmount: displayAmount,
          name: activeContact.alias,
          amount: displayAmount,
          status: "completed",
          type: "sent",
        };

        const updatedContact: Contact = {
          ...contactForLog,
          transactions: [...(contactForLog.transactions ?? []), newTransaction],
          updatedAt: new Date().toISOString(),
        };

        // Only a log of a send that already happened, so failing to save it must not report a failed send.
        await AsyncStorage.setItem(contactKey(contactForLog.id), JSON.stringify(updatedContact)).catch((err) =>
          logger.error('CONTACT_TRANSACTION_SAVE_FAILED', { err }),
        );
      }

      // Replaced, not pushed, so swiping or Android back cannot return to the finished send.
      router.replace({
        pathname: "/(tabs)/(wallet)/transaction-details",
        params: {
          transaction: JSON.stringify(walletActivityEntryToDisplayItem({ ...entry, id: txHash })),
          from: TRANSACTION_FROM_SEND,
        },
      });

      showMessage(`Sent ${displayAmount}`, "info");
    } catch (error) {
      if (isUserCancelledPasskeyError(error)) {
        // Quiet, distinct outcome - no scary red error toast for a user
        // dismissing their own biometric prompt.
        logger.debug('SEND_CANCELLED_BY_USER');
        return;
      }
      logger.error('SEND_FAILED', { error });
      showMessage("Failed to send transaction", "error");
    } finally {
      setIsLoading(false);
      setAmount('0');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={headerHeight}
      style={{ flex: 1 }}
    >
      <ThemedView className='flex-1'>
        <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps='handled'>
          <SendRecipientSection
            isLoading={isBusy}
            contacts={to.contacts}
            activeContact={activeContact}
            selectedContactId={to.selectedContactId}
            showContactPicker={to.showContactPicker}
            onToggleContactPicker={to.toggleContactPicker}
            onSelectContact={to.selectContact}
            onScanQr={to.scanQr}
            recipientSource={to.recipientSource}
            addressFieldValue={to.addressFieldValue}
            isRecipientLocked={to.isRecipientLocked}
            showAddressError={to.showAddressError}
            onChangeAddress={to.applyAddressInput}
            onClearRecipient={to.clearRecipient}
            onPasteAddress={to.pasteAddress}
          />

          <SendAmountSection
            amount={amount}
            isLoading={isBusy}
            onAmountFocusChange={handleAmountFocus}
            onChangeAmount={handleAmountChange}
            onMaxPress={handleMaxPress}
            maxDisabled={maxDisabled}
            onOpenTokenPicker={() => { Keyboard.dismiss(); tokenSheetRef.current?.snapToIndex(0); }}
            selectedSymbol={selectedSymbol}
            isBalanceLoading={isBalanceLoading}
            isBalanceKnown={isBalanceKnown}
            balance={balance}
          />
        </ScrollView>

        <BottomActionBar>
          <SendReview
            recipientLabel={to.recipientLabel}
            amountLabel={`${trimmedAmount || '0'} ${selectedSymbol}`}
            networkFeeLabel={networkFeeLabel}
            showSeparateFeeNote={!!gasEstimate && !gasEstimate.isSponsored && !isEthSelected}
            totalLabel={totalLabel}
            insufficientForGas={insufficientForGas}
          />
          <Pressable
            onPress={handleSend}
            disabled={!canSend}
            className='w-full py-3 rounded-3xl'
            style={{ backgroundColor: colors.secondary, opacity: canSend ? 1 : 0.5 }}
          >
            {isLoading ? <ActivityIndicator size='small' /> :
            <ThemedText lightColor="#000000" darkColor='black' className='text-center'>Confirm & Send {amount} {selectedSymbol}</ThemedText>}
          </Pressable>
        </BottomActionBar>

        <TokenPickerSheet
          ref={tokenSheetRef}
          tokens={sendableTokens}
          selectedId={pickedId}
          onSelect={(token) => { setPickedId(tokenId(token)); tokenSheetRef.current?.close(); }}
        />
      </ThemedView>
    </KeyboardAvoidingView>
  )
}
export default SendToContact;
