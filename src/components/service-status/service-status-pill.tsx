import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useBffHealth } from '@/hooks/use-bff-health';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import type { Palette } from '@/theme/colors';
import { BADGE_BUTTON_SIZE, BADGE_HIT_SLOP, MORPH_MS, StatusIcon } from './service-status-badge';
import { useServiceStatusStore, type BadgeAnchor } from './service-status-store';

const MESSAGE = 'Service experiencing issues. Some features may be unavailable.';
const FIRST_SHOW_MS = 4_000;
const GROW_MS = 250;
const SWIPE_UP_TO_CLOSE = -20;
const EDGE = 12;
const PAD = 4;

/**
 * Floating message shown when the server reports a problem. It grows out of the header
 * badge, and its X is drawn on top of that badge, so the badge itself looks like it turns into the X.
 */
export function ServiceStatusPill() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const { isHealthy } = useBffHealth();
  const { isOpen, closeAfterMs, anchor, open, close } = useServiceStatusStore();
  const progress = useSharedValue(0);
  const iconOpacity = useSharedValue(0);
  const bodyHeight = useSharedValue(BADGE_BUTTON_SIZE + PAD * 2);

  useEffect(() => {
    if (isHealthy) {
      close();
      return;
    }
    open(FIRST_SHOW_MS);
    AccessibilityInfo.announceForAccessibility(MESSAGE);
  }, [isHealthy, open, close]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(close, closeAfterMs);
    return () => clearTimeout(timer);
  }, [isOpen, closeAfterMs, close]);

  const visible = isOpen && !isHealthy;
  useEffect(() => {
    progress.value = withTiming(visible ? 1 : 0, { duration: reduceMotion ? 0 : GROW_MS });
    // Keep the X on screen until it has folded back into `!`, then the header badge underneath takes over.
    iconOpacity.value = visible ? 1 : withDelay(reduceMotion ? 0 : MORPH_MS, withTiming(0, { duration: 0 }));
  }, [visible, reduceMotion, progress, iconOpacity]);

  // Screens without a badge (modals, QR) fall back to the usual top-right header spot.
  const at: BadgeAnchor = anchor ?? {
    x: windowWidth - 16 - BADGE_BUTTON_SIZE,
    y: insets.top + PAD,
    size: BADGE_BUTTON_SIZE,
  };
  const pillRight = windowWidth - (at.x + at.size) - PAD;
  const bodyWidth = windowWidth - EDGE - pillRight;
  // The badge's centre inside the pill, so the pill stretches out from the badge in every direction.
  const originX = bodyWidth - PAD - at.size / 2;
  const originY = PAD + at.size / 2;

  // Starts at the badge's size and stretches to full size; the text fades in once there is room for it.
  const bodyStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const startX = at.size / bodyWidth;
    const startY = at.size / bodyHeight.value;
    return {
      opacity: p > 0.01 ? 1 : 0,
      transform: [{ scaleX: startX + (1 - startX) * p }, { scaleY: startY + (1 - startY) * p }],
    };
  });
  const textStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.6, 1], [0, 1], Extrapolation.CLAMP),
  }));
  const iconStyle = useAnimatedStyle(() => ({ opacity: iconOpacity.value }));

  const swipeUp = Gesture.Pan()
    .runOnJS(true)
    .onEnd((e) => {
      if (e.translationY < SWIPE_UP_TO_CLOSE) close();
    });

  if (isHealthy) return null;

  return (
    <>
      <GestureDetector gesture={swipeUp}>
        <Animated.View
          pointerEvents={visible ? 'auto' : 'none'}
          onLayout={(e) => { bodyHeight.value = e.nativeEvent.layout.height; }}
          style={[
            styles.body,
            {
              top: at.y - PAD,
              right: pillRight,
              minHeight: at.size + PAD * 2,
              paddingRight: at.size + PAD * 2,
              transformOrigin: `${originX}px ${originY}px`,
            },
            bodyStyle,
          ]}
          accessibilityLiveRegion="polite"
        >
          <Animated.View style={textStyle}>
            <ThemedText style={styles.text}>{MESSAGE}</ThemedText>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
      <Animated.View
        pointerEvents={visible ? 'auto' : 'none'}
        style={[styles.icon, { left: at.x, top: at.y, width: at.size, height: at.size }, iconStyle]}
      >
        <Pressable
          onPress={close}
          hitSlop={BADGE_HIT_SLOP}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Close service message"
        >
          <StatusIcon open={visible} />
        </Pressable>
      </Animated.View>
    </>
  );
}

const createStyles = (colors: Palette) => StyleSheet.create({
  body: {
    position: 'absolute',
    left: EDGE,
    justifyContent: 'center',
    paddingLeft: 16,
    borderRadius: 16,
    backgroundColor: colors.warning,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: {
    paddingVertical: 8,
    color: colors.destructiveForeground,
    fontSize: 15,
  },
  icon: {
    position: 'absolute',
    // Above the card's shadow on Android, where elevation decides what draws on top.
    zIndex: 1,
    elevation: 7,
  },
  iconButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
