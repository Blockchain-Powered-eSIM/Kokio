import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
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
import { useContentFrame } from '@/hooks/use-content-width';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import type { Palette } from '@/theme/colors';
import { BADGE_BUTTON_SIZE, BADGE_HIT_SLOP, BADGE_SIZE, MORPH_MS, StatusIcon } from './service-status-badge';
import { useServiceStatusStore, type BadgeAnchor } from './service-status-store';

const MESSAGE = 'Service experiencing issues. Some features may be unavailable.';
const FIRST_SHOW_MS = 4_000;
const GROW_MS = 250;
const SWIPE_UP_TO_CLOSE = -20;
const EDGE = 12;
const PAD = 4;
const RADIUS = 16;

/**
 * Floating message shown when the server reports a problem. It grows out of the header
 * badge, and its X is drawn on top of that badge, so the badge itself looks like it turns into the X.
 */
export function ServiceStatusPill() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const frame = useContentFrame();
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
    x: frame.left + frame.width - 16 - BADGE_BUTTON_SIZE,
    y: insets.top + PAD,
    size: BADGE_BUTTON_SIZE,
  };
  // Open, it spans the page, not the window, so on a wide screen it stays as wide as the content and wraps.
  const openLeft = frame.left + EDGE;
  const bodyWidth = at.x + at.size + PAD - openLeft;
  // Closed, the popup is exactly the badge's orange circle; open, it is the full rounded rectangle.
  const closedLeft = at.x + (at.size - BADGE_SIZE) / 2;
  const closedTop = at.y + (at.size - BADGE_SIZE) / 2;
  const openTop = at.y - PAD;

  // Real size and corner rounding are animated (not a scale), so the corners stay round throughout.
  const shapeStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p > 0.01 ? 1 : 0,
      left: interpolate(p, [0, 1], [closedLeft, openLeft]),
      top: interpolate(p, [0, 1], [closedTop, openTop]),
      width: interpolate(p, [0, 1], [BADGE_SIZE, bodyWidth]),
      height: interpolate(p, [0, 1], [BADGE_SIZE, bodyHeight.value]),
      borderRadius: interpolate(p, [0, 1], [BADGE_SIZE / 2, RADIUS]),
    };
  });
  const clipStyle = useAnimatedStyle(() => ({
    borderRadius: interpolate(progress.value, [0, 1], [BADGE_SIZE / 2, RADIUS]),
  }));
  // The text keeps its final place on screen while the shape grows around it, and fades in once there is room.
  const textStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      left: openLeft - interpolate(p, [0, 1], [closedLeft, openLeft]),
      top: openTop - interpolate(p, [0, 1], [closedTop, openTop]),
      opacity: interpolate(p, [0.6, 1], [0, 1], Extrapolation.CLAMP),
    };
  });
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
          style={[styles.shape, shapeStyle]}
          accessibilityLiveRegion="polite"
        >
          <Animated.View style={[styles.clip, clipStyle]}>
            <Animated.View
              onLayout={(e) => bodyHeight.set(e.nativeEvent.layout.height)}
              style={[
                styles.content,
                { width: bodyWidth, minHeight: at.size + PAD * 2, paddingRight: at.size + PAD * 2 },
                textStyle,
              ]}
            >
              <ThemedText style={styles.text}>{MESSAGE}</ThemedText>
            </Animated.View>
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
  shape: {
    position: 'absolute',
    backgroundColor: colors.warning,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  // Separate from `shape` because clipping on iOS would also cut off the shadow.
  clip: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  content: {
    position: 'absolute',
    justifyContent: 'center',
    paddingLeft: 16,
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
