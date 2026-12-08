import React from 'react';
import { Image, Modal, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { MAX_POPUP_WIDTH } from '@/lib/constants/layout';
import type { Palette } from '@/theme/colors';

interface HardUpdateScreenProps {
  visible: boolean;
  installedVersion: string | null;
  requiredVersion: string | null | undefined;
  onUpdate: () => void;
}

// Android back must not close it: the only way on is updating.
const ignoreBack = () => {};

/** Covers the whole app when the installed version is below the minimum the backend supports. */
export function HardUpdateScreen({ visible, installedVersion, requiredVersion, onUpdate }: HardUpdateScreenProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <Modal visible={visible} animationType='fade' onRequestClose={ignoreBack} statusBarTranslucent>
      {/* Scrolls on short screens, such as a flip phone's cover screen, so the button is never cut off. */}
      <ScrollView style={styles.screen} contentContainerStyle={styles.container} accessibilityViewIsModal>
        <View style={styles.column}>
          <Image source={require('@/assets/images/kokio-text.png')} style={styles.logo} />
          <ThemedText bold variant='xl' style={styles.title}>
            Update required
          </ThemedText>
          <ThemedText style={styles.body}>
            This version of Kokio is no longer supported. Update to continue using the app.
          </ThemedText>
          <Button onPress={onUpdate} style={styles.update}>
            Update
          </Button>
          {!!installedVersion && !!requiredVersion && (
            <ThemedText variant='sm' style={styles.versions}>
              Installed {installedVersion} · Needs {requiredVersion}
            </ThemedText>
          )}
        </View>
      </ScrollView>
    </Modal>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    container: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
      paddingVertical: 48,
    },
    column: {
      width: '100%',
      maxWidth: MAX_POPUP_WIDTH,
      alignItems: 'center',
    },
    logo: {
      height: 72,
      resizeMode: 'contain',
    },
    title: {
      marginTop: 24,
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
    versions: {
      marginTop: 16,
      textAlign: 'center',
      color: colors.mutedForeground,
    },
  });
