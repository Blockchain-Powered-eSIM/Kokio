/**
 * PasskeyRemovalModal — shown after ACCOUNT_DELETED.
 *
 * Why this exists: the BFF spec states the Auth Server is intentionally NOT informed of account deletion.
 * The passkey therefore remains registered and will keep authenticating successfully.
 * The user can "log in" forever and every authenticated call will return ACCOUNT_DELETED (404).
 * Removing the credential is a step only the user can perform, in their platform password manager.
 */
import React from 'react';
import { Modal, View, Platform, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { ThemedText } from '@/components/themed-text';
import { Button, ButtonRow } from '@/components/ui/button';
import { useTheme } from '@/providers/theme-context';
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { Palette } from "@/theme/colors";
import { openAppSettings } from '../open-app-settings';
import { MAX_POPUP_WIDTH } from '@/lib/constants/layout';

interface Props {
  visible: boolean;
  onDismiss: () => void;
}

const STEPS = Platform.select({
  ios: [
    'Open the Settings (or Passwords) app.',
    'Tap Passwords/Passkeys, then authenticate.',
    'Find the entry for kokio.app and delete it.',
  ],
  android: [
    'Open Google Password Manager, or the password manager app in use.',
    'Find the passkey for kokio.app.',
    'Delete the passkey.',
  ],
  default: ['Open the password manager and delete the passkey for kokio.app.'],
}) as string[];

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    scrim: {
      flex: 1,
      justifyContent: 'center',
      padding: 20,
      backgroundColor: 'rgba(0,0,0,0.40)',
    },
    card: {
      width: '100%',
      maxWidth: MAX_POPUP_WIDTH,
      alignSelf: 'center',
      backgroundColor: colors.modalBackground,
      borderRadius: 25,
      padding: 22,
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
      fontWeight: '300',
      fontFamily: 'Lexend-Light',
      color: colors.text,
      marginBottom: 12,
    },
    steps: { marginVertical: 8 },
    step: {
      fontSize: 13,
      lineHeight: 22,
      fontWeight: '300',
      fontFamily: 'Lexend-Light',
      color: colors.foreground,
    },
    note: {
      fontSize: 12,
      lineHeight: 18,
      fontWeight: '300',
      fontFamily: 'Lexend-Light',
      color: colors.foreground,
      marginTop: 12,
    },
    actions: {
      marginTop: 24,
    },
  });

export const PasskeyRemovalModal: React.FC<Props> = ({ visible, onDismiss }) => {
  const styles = useThemedStyles(createStyles);
  const { isDark } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <BlurView
        intensity={60}
        tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterial'}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.scrim}>
        <View style={styles.card}>
          <ThemedText style={styles.title}>Account deleted</ThemedText>

          <ThemedText style={styles.body}>
            The account and its credentials have been removed from our servers. To delete everything
            from this device too, uninstall the Kokio app and delete the associated passkey.
          </ThemedText>

          <ThemedText style={styles.body}>
            Until it&apos;s removed, this device still holds a passkey for Kokio. It no
            longer grants access to anything, since the account behind it is gone, but it
            keeps appearing in the password manager.
          </ThemedText>

          <View style={styles.steps}>
            {STEPS.map((step, i) => (
              <ThemedText key={i} style={styles.step}>
                {i + 1}. {step}
              </ThemedText>
            ))}
          </View>

          <ThemedText style={styles.note}>
            Any eSIM already paid for KEEPS working until it expires. To use Kokio
            again, create a new account which generates a new passkey and a new wallet.
            The deleted account cannot be restored.
          </ThemedText>

          <ButtonRow style={styles.actions}>
            {Platform.OS === 'ios' && (
              <Button variant="outlined" onPress={openAppSettings}>Open Settings</Button>
            )}
            <Button onPress={onDismiss}>Done</Button>
          </ButtonRow>
        </View>
      </View>
    </Modal>
  );
};
