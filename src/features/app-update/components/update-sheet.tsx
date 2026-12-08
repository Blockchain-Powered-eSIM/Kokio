import React, { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { useBottomInset } from '@/hooks/use-bottom-inset';
import { useTheme } from '@/providers/theme-context';
import { MAX_CONTENT_WIDTH } from '@/lib/constants/layout';
import type { Palette } from '@/theme/colors';

interface UpdateSheetProps {
  visible: boolean;
  /** Below the minimum version: no "Not now", and tapping outside or Android back does nothing. */
  required: boolean;
  installedVersion: string | null;
  requiredVersion?: string | null;
  onUpdate: () => void;
  /** Soft prompt only: "Not now", tapping outside and Android back. */
  onDismiss: () => void;
}

// A required update must not be closed by Android back or a tap outside.
const doNothing = () => {};
// kokio-mascot.png is trimmed to the drawing's edges: 360x345.
const MASCOT_ASPECT = 345 / 360;

/**
 * The update prompt, as a popup from the bottom. A Modal, so it sits above the sign-in sheet and every other popup.
 * Soft: offers the newer store version and can be dismissed. Required: the only way on is updating.
 */
export function UpdateSheet({ visible, required, installedVersion, requiredVersion, onUpdate, onDismiss }: UpdateSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { isDark } = useTheme();
  const bottomInset = useBottomInset(20);
  const close = required ? doNothing : onDismiss;
  // The mascot is drawn exactly as wide as the "Kokio" label under it, measured so it follows the text size setting.
  const [brandWidth, setBrandWidth] = useState(56);

  return (
    <Modal visible={visible} transparent animationType='fade' onRequestClose={close} statusBarTranslucent>
      <View style={styles.overlay}>
        {/* Same frosted backdrop as the sign-in popup. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false}>
          <BlurView
            intensity={100}
            tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterial'}
            blurMethod='none'
            style={StyleSheet.absoluteFill}
          />
        </Pressable>
        <View style={[styles.sheet, { paddingBottom: bottomInset }]} accessibilityViewIsModal>
          <Image
            source={require('@/assets/images/kokio-mascot.png')}
            style={{ width: brandWidth, height: brandWidth * MASCOT_ASPECT }}
          />
          <ThemedText style={styles.brand} onLayout={(e) => setBrandWidth(e.nativeEvent.layout.width)}>
            Kokio
          </ThemedText>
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
    },
    sheet: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      alignItems: 'center',
      paddingHorizontal: 24,
      paddingTop: 32,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: colors.background,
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
      fontSize: 22,
      lineHeight: 28,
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
    // Secondary to Update: smaller, but still a 44pt tap target. Matches the sign-in popup's Cancel.
    notNow: {
      minHeight: 44,
      justifyContent: 'center',
      marginTop: 4,
    },
    notNowText: {
      color: colors.foreground,
      fontSize: 14,
      fontWeight: '600',
    },
    versions: {
      marginTop: 16,
      minHeight: 28,
      textAlign: 'center',
      color: colors.foreground,
    },
  });
