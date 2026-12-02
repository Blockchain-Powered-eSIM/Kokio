/**
 * DeleteAccountModal — type-to-confirm gate for DELETE /account.
 *
 * The consequences:
 *   1. Irreversible. No recovery path exists for anyone, including the operator.
 *   2. Paid eSIMs KEEP WORKING until expiry.
 *   3. Kokio wallet funds and store credit are forfeited, not recoverable.
 *   4. On-chain records are immutable and cannot be deleted by anyone.
 */
import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  View,
  TextInput,
  StyleSheet,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow } from '@/components/ui/button';
import { useTheme } from '@/providers/theme-context';
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import type { Palette } from "@/theme/colors";
import { StepUpCancelledError } from '@/lib/auth/errors';
import { logger } from '@/lib/logger';

const CONFIRM_WORD = 'DELETE';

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
      padding: 20,
      backgroundColor: 'rgba(0,0,0,0.40)',
    },
    card: {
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
    actions: { marginTop: 24 },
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
      setError('Deletion failed. Your account has not been changed. Please try again.');
      setBusy(false);
    }
  }, [armed, onConfirm]);

  // The input and buttons sit at the bottom of a long card, so bring them into view when the keyboard opens.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (!visible) return;
    const sub = Keyboard.addListener('keyboardDidShow', () => scrollRef.current?.scrollToEnd({ animated: true }));
    return () => sub.remove();
  }, [visible]);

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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.scrim}>
        <View style={styles.card}>
          <ScrollView
            ref={scrollRef}
            keyboardShouldPersistTaps="handled"
            alwaysBounceVertical={false}
            showsVerticalScrollIndicator={false}
          >
          <ThemedText style={styles.title}>Delete account</ThemedText>

          <ThemedText style={styles.body}>
            This permanently deletes your account. It cannot be undone, not by you, and
            not by us. There is no recovery.
          </ThemedText>

          <View style={styles.bullets}>
            <ThemedText style={styles.bullet}>
              • Your eSIMs keep working. Any plan you have already paid for stays active on
              your device until it expires. Deleting your account does not cancel or refund it.
            </ThemedText>
            <ThemedText style={styles.bullet}>
              • You lose any funds in your Kokio wallet and any store credit on your account.
              Move or spend them first. They cannot be recovered after deletion.
            </ThemedText>
            <ThemedText style={styles.bullet}>
              • You lose access to your order history, eSIM details, and wallet in this app.
            </ThemedText>
            <ThemedText style={styles.bullet}>
              • On-chain records are permanent. Transactions already published to the
              blockchain cannot be deleted by anyone.
            </ThemedText>
            <ThemedText style={styles.bullet}>
              • You will need to remove your passkey yourself. We will show you how in the
              next step.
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

          <ButtonRow style={styles.actions}>
            <Button variant="outlined" onPress={handleCancel} disabled={busy}>Cancel</Button>
            <Button variant="danger" onPress={handleConfirm} disabled={!armed} loading={busy}>
              Delete account
            </Button>
          </ButtonRow>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
