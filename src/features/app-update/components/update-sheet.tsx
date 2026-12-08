import React from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { HeaderGlass } from '@/components/header';
import { HeaderIconButton } from '@/components/navigation/stack-header';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { useBottomInset } from '@/hooks/use-bottom-inset';
import { MAX_CONTENT_WIDTH } from '@/lib/constants/layout';
import type { Palette } from '@/theme/colors';

interface UpdateSheetProps {
  visible: boolean;
  /** Below the minimum version: no close button, no "Not now", and tapping outside or Android back does nothing. */
  required: boolean;
  installedVersion: string | null;
  requiredVersion?: string | null;
  onUpdate: () => void;
  /** Soft prompt only: the close button, "Not now", tapping outside and Android back. */
  onDismiss: () => void;
}

// A required update must not be closed by Android back or a tap outside.
const doNothing = () => {};

/**
 * The update prompt, as a popup from the bottom. A Modal, so it sits above the sign-in sheet and every other popup.
 * Soft: offers the newer store version and can be dismissed. Required: the only way on is updating.
 */
export function UpdateSheet({ visible, required, installedVersion, requiredVersion, onUpdate, onDismiss }: UpdateSheetProps) {
  const styles = useThemedStyles(createStyles);
  const bottomInset = useBottomInset(20);
  const close = required ? doNothing : onDismiss;

  return (
    <Modal visible={visible} transparent animationType='slide' onRequestClose={close} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
        <View style={[styles.sheet, { paddingBottom: bottomInset }]} accessibilityViewIsModal>
          <View style={styles.closeRow}>
            {!required && (
              <HeaderGlass>
                <HeaderIconButton icon='close' onPress={onDismiss} accessibilityLabel='Close' />
              </HeaderGlass>
            )}
          </View>
          <Image source={require('@/assets/images/kokio-mascot.png')} style={styles.logo} />
          <ThemedText style={styles.brand}>Kokio</ThemedText>
          <ThemedText style={styles.title}>
            {required ? 'Update required' : 'Update available'}
          </ThemedText>
          <ThemedText style={styles.body}>
            {required
              ? 'This version of Kokio is no longer supported. Update to continue using the app.'
              : 'A new version of Kokio is out, with fixes and improvements.'}
          </ThemedText>
          <Button variant='commit' onPress={onUpdate} style={styles.update}>
            Update
          </Button>
          {required ? (
            !!installedVersion &&
            !!requiredVersion && (
              <ThemedText style={styles.versions}>
                Installed {installedVersion} · Needs {requiredVersion}
              </ThemedText>
            )
          ) : (
            <Pressable onPress={onDismiss} accessibilityRole='button' style={styles.notNow}>
              <ThemedText style={styles.notNowText}>Not now</ThemedText>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: colors.overlayMedium,
    },
    sheet: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      alignItems: 'center',
      paddingHorizontal: 24,
      paddingTop: 12,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: colors.background,
    },
    // Keeps the same height with or without the close button, so both prompts line up.
    closeRow: {
      alignSelf: 'stretch',
      alignItems: 'flex-end',
      minHeight: 44,
    },
    logo: {
      width: 96,
      height: 96,
    },
    brand: {
      marginTop: 4,
      fontFamily: 'Lexend-SemiBold',
      fontSize: 18,
      lineHeight: 24,
      color: colors.text,
    },
    // The largest text: it says what the popup is about.
    title: {
      marginTop: 16,
      fontFamily: 'Lexend-SemiBold',
      fontSize: 28,
      lineHeight: 34,
      textAlign: 'center',
      color: colors.text,
    },
    body: {
      marginTop: 8,
      textAlign: 'center',
      color: colors.foreground,
      lineHeight: 22,
    },
    update: {
      alignSelf: 'stretch',
      marginTop: 28,
    },
    notNow: {
      minHeight: 44,
      justifyContent: 'center',
      marginTop: 4,
    },
    notNowText: {
      color: colors.foreground,
      fontWeight: '600',
    },
    versions: {
      marginTop: 16,
      minHeight: 28,
      textAlign: 'center',
      color: colors.foreground,
    },
  });
