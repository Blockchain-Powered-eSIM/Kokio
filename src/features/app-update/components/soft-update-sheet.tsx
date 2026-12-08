import React, { useEffect, useRef } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { HeaderGlass } from '@/components/header';
import { HeaderIconButton } from '@/components/navigation/stack-header';
import { useColors } from '@/hooks/use-colors';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { useBottomInset } from '@/hooks/use-bottom-inset';
import { useContentFrame } from '@/hooks/use-content-width';
import type { Palette } from '@/theme/colors';

interface SoftUpdateSheetProps {
  visible: boolean;
  onUpdate: () => void;
  /** Swipe down, the backdrop, the close button and "Not now" all dismiss it. */
  onDismiss: () => void;
}

/** Offers a newer store version. Dismissible; the caller decides how long it stays dismissed. */
export function SoftUpdateSheet({ visible, onUpdate, onDismiss }: SoftUpdateSheetProps) {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const bottomInset = useBottomInset(20);
  const ref = useRef<BottomSheet>(null);
  // Mounted at the root, outside the tabs' width cap, so it lines up with the page like the sign-in sheet.
  const frame = useContentFrame();
  const sideMargins = { marginLeft: frame.left, marginRight: useWindowDimensions().width - frame.left - frame.width };

  useEffect(() => {
    if (visible) ref.current?.snapToIndex(0);
    else ref.current?.close();
  }, [visible]);

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      enableDynamicSizing
      enablePanDownToClose
      onClose={onDismiss}
      style={sideMargins}
      backgroundStyle={{ backgroundColor: colors.sheetBackground }}
      backdropComponent={(props) => (
        <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.5} />
      )}
    >
      <BottomSheetView style={[styles.content, { paddingBottom: bottomInset }]}>
        {/* Same glass circle as the header buttons. */}
        <View style={styles.closeRow}>
          <HeaderGlass>
            <HeaderIconButton icon='close' onPress={onDismiss} accessibilityLabel='Close' />
          </HeaderGlass>
        </View>
        <Image source={require('@/assets/images/kokio-text.png')} style={styles.logo} />
        <ThemedText bold variant='xl' style={styles.title}>
          Update available
        </ThemedText>
        <ThemedText style={styles.body}>A new version of Kokio is out, with fixes and improvements.</ThemedText>
        <Button onPress={onUpdate} style={styles.update}>
          Update
        </Button>
        <Pressable onPress={onDismiss} accessibilityRole='button' style={styles.notNow}>
          <ThemedText style={styles.notNowText}>Not now</ThemedText>
        </Pressable>
      </BottomSheetView>
    </BottomSheet>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    content: {
      alignItems: 'center',
      paddingHorizontal: 24,
      paddingTop: 4,
    },
    closeRow: {
      alignSelf: 'flex-end',
    },
    logo: {
      height: 60,
      resizeMode: 'contain',
      marginTop: 4,
    },
    title: {
      marginTop: 20,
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
      color: colors.mutedForeground,
      fontWeight: '600',
    },
  });
