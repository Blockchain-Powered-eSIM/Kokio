/**
 * DeleteAccountModal — type-to-confirm gate for DELETE /account.
 *
 * The consequences:
 *   1. Irreversible. No recovery path exists for anyone, including the operator.
 *   2. Paid eSIMs KEEP WORKING until expiry.
 *   3. Kokio wallet funds and store credit are forfeited, not recoverable.
 *   4. On-chain records are immutable and cannot be deleted by anyone.
 */
import React, { useState, useCallback, useRef } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  View,
  TextInput,
  StyleSheet,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { useKeyboardHeight } from '@/components/keyboard-screen';
import { useTheme } from '@/providers/theme-context';
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import type { Palette } from "@/theme/colors";
import { StepUpCancelledError } from '@/lib/auth/errors';
import { logger } from '@/lib/logger';
import { MAX_POPUP_WIDTH } from '@/lib/constants/layout';

const CONFIRM_WORD = 'DELETE';
const SCRIM_PADDING = 20;

interface Props {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    scrim: {
      flex: 1,
      justifyContent: 'center',
      padding: SCRIM_PADDING,
      backgroundColor: 'rgba(0,0,0,0.40)',
    },
    card: {
      width: '100%',
      maxWidth: MAX_POPUP_WIDTH,
      alignSelf: 'center',
      backgroundColor: colors.modalBackground,
      borderRadius: 25,
      padding: 22,
      flexShrink: 1,
    },
    title: {
      fontSize: 22,
      fontWeight: '300',
      fontFamily: 'Lexend-Light',
      color: colors.text,
      marginBottom: 12,
    },
    body: {
      fontSize: 14,
      lineHeight: 20,
      fontFamily: 'Lexend-Light',
      fontWeight: '300',
      color: colors.text,
      marginBottom: 14,
    },
    bullets: { marginBottom: 18 },
    bullet: {
      fontSize: 13,
      lineHeight: 19,
      fontFamily: 'Lexend-Light',
      fontWeight: '300',
      color: colors.foreground,
      marginBottom: 8,
    },
    prompt: {
      fontSize: 13,
      fontFamily: 'Lexend-Light',
      color: colors.foreground,
      marginBottom: 8,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.foreground,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: colors.text,
      fontFamily: 'Lexend-Light',
      fontSize: 16,
      letterSpacing: 2,
    },
    error: {
      color: colors.destructive,
      fontFamily: 'Lexend-Light',
      fontSize: 13,
      marginTop: 10,
    },
    actions: { marginTop: 24, gap: 12 },
  });

export const DeleteAccountModal: React.FC<Props> = ({ visible, onCancel, onConfirm }) => {
  const styles = useThemedStyles(createStyles);
  const { isDark } = useTheme();
  const colors = useColors();

  const [input, setInput] = useState('');
  const [busy, setBusy]   = useState(false);
  const [error, setError] = useState('');

  const armed = input.trim().toUpperCase() === CONFIRM_WORD && !busy;

  const handleConfirm = useCallback(async () => {
    if (!armed) return;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (err) {
      // User dismissed the passkey prompt — not an error state, just abort.
      if (err instanceof StepUpCancelledError) {
        setBusy(false);
        return;
      }
      logger.error('ACCOUNT_DELETE_FAILED', { err });
      setError('Deletion failed. The account has not been changed. Please try again.');
      setBusy(false);
    }
  }, [armed, onConfirm]);

  // Known as the keyboard starts to open, so the card takes its final size at once, before the keyboard arrives.
  // Android shrinks the popup's window for the keyboard itself, so only iOS needs the room made.
  const keyboardHeight = useKeyboardHeight();
  const keyboardInset = Platform.OS === 'ios' ? keyboardHeight : 0;
  // The input and buttons are at the bottom of a long card. Scrolling once the card has its new size reaches the real bottom.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const keepBottomInView = () => {
    if (keyboardHeight > 0) scrollRef.current?.scrollToEnd({ animated: false });
  };

  const handleCancel = useCallback(() => {
    if (busy) return;
    setInput('');
    setError('');
    onCancel();
  }, [busy, onCancel]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleCancel}>
      <BlurView
        intensity={60}
        tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterial'}
        style={StyleSheet.absoluteFill}
      />
      {/* The card shrinks to the space above the keyboard and scrolls, so the input and both buttons stay in view. */}
      <View style={[styles.scrim, { paddingBottom: SCRIM_PADDING + keyboardInset }]}>
        <View style={styles.card}>
          <ScrollView
            ref={scrollRef}
            onLayout={keepBottomInView}
            keyboardShouldPersistTaps="handled"
            alwaysBounceVertical={false}
            showsVerticalScrollIndicator={false}
          >
          <ThemedText style={styles.title}>Delete account</ThemedText>

          <ThemedText style={styles.body}>
            This permanently deletes the account. It cannot be undone by anyone, Kokio
            included. There is no recovery.
          </ThemedText>

          <View style={styles.bullets}>
            <ThemedText style={styles.bullet}>
              • eSIMs keep working. Any plan already paid for stays active on this
              device until it expires. Deleting the account does not cancel or refund it.
            </ThemedText>
            <ThemedText style={styles.bullet}>
              • Any funds in the Kokio wallet and any store credit on the account are lost.
              Move or spend them first. They cannot be recovered after deletion.
            </ThemedText>
            <ThemedText style={styles.bullet}>
              • Order history, eSIM details and the wallet are no longer available in this app.
            </ThemedText>
            <ThemedText style={styles.bullet}>
              • On-chain records are permanent. Transactions already published to the
              blockchain cannot be deleted by anyone.
            </ThemedText>
            <ThemedText style={styles.bullet}>
              • The passkey has to be removed by hand from the password manager. The next
              step shows how.
            </ThemedText>
          </View>

          <ThemedText style={styles.prompt}>Type {CONFIRM_WORD} to confirm.</ThemedText>

          <TextInput
            value={input}
            onChangeText={setInput}
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!busy}
            placeholder={CONFIRM_WORD}
            placeholderTextColor={colors.foreground}
            style={styles.input}
            accessibilityLabel={`Type ${CONFIRM_WORD} to confirm account deletion`}
          />

          {!!error && <ThemedText style={styles.error}>{error}</ThemedText>}

          {/* Stacked so the full label fits. The safe choice is first and filled; Delete is outlined in red. */}
          <View style={styles.actions}>
            <Button onPress={handleCancel} disabled={busy}>Cancel</Button>
            <Button variant="danger-outline" onPress={handleConfirm} disabled={!armed} loading={busy}>
              Delete account
            </Button>
          </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
