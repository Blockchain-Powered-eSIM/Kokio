import { useCallback, useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useColors } from '@/hooks/use-colors';
import { useBffHealth } from '@/hooks/use-bff-health';
import { useServiceStatusStore } from './service-status-store';

/** Diameter of the orange circle. */
export const BADGE_SIZE = 24;
const STROKE = 2.5;
export const MORPH_MS = 220;
/** Tap area around the badge circle; the pill's X uses the same size so it lands exactly on the badge. */
export const BADGE_BUTTON_SIZE = 36;
/** Extra touch margin around the badge button. */
export const BADGE_HIT_SLOP = 10;
/** How long the pill stays open after the badge is tapped. */
export const TAPPED_OPEN_MS = 5_000;

// `!` is a long stroke over a dot. Opening stretches the dot into a second stroke and
// turns both 45° in opposite directions, like scissors opening into an X.
const STROKE_SHAPES = {
  bar: { closedLength: 9, closedY: -2.5, angle: 45 },
  dot: { closedLength: STROKE, closedY: 5.5, angle: -45 },
};
const OPEN_LENGTH = 12;

function Stroke({ shape, progress, color }: {
  shape: typeof STROKE_SHAPES.bar;
  progress: SharedValue<number>;
  color: string;
}) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const length = shape.closedLength + (OPEN_LENGTH - shape.closedLength) * p;
    return {
      height: length,
      marginTop: -length / 2,
      transform: [
        { translateY: shape.closedY * (1 - p) },
        { rotate: `${shape.angle * p}deg` },
      ],
    };
  });
  return <Animated.View style={[styles.stroke, { backgroundColor: color }, style]} />;
}

/** Orange circle holding a `!` that turns into an X when `open` is true. */
export function StatusIcon({ open }: { open: boolean }) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(open ? 1 : 0, { duration: reduceMotion ? 0 : MORPH_MS });
  }, [open, reduceMotion, progress]);

  return (
    <View style={[styles.circle, { backgroundColor: colors.warning }]}>
      <Stroke shape={STROKE_SHAPES.bar} progress={progress} color={colors.destructiveForeground} />
      <Stroke shape={STROKE_SHAPES.dot} progress={progress} color={colors.destructiveForeground} />
    </View>
  );
}

/** Header item shown while the server reports a problem. Tapping it opens the message. */
export function ServiceStatusBadge() {
  const { isHealthy } = useBffHealth();
  const isFocused = useIsFocused();
  const open = useServiceStatusStore((s) => s.open);
  const close = useServiceStatusStore((s) => s.close);
  const setAnchor = useServiceStatusStore((s) => s.setAnchor);
  const { width: windowWidth } = useWindowDimensions();
  const ref = useRef<ComponentRef<typeof View>>(null);

  // Screens behind the current one keep their badges mounted, so only the focused one reports.
  // A screen that is still being laid out measures near the top-left corner; the badge never sits there.
  const reportAnchor = useCallback((then?: () => void) => {
    ref.current?.measureInWindow((x, y, size) => {
      if (size > 0 && x > windowWidth / 2) setAnchor({ x, y, size });
      then?.();
    });
  }, [setAnchor, windowWidth]);

  useEffect(() => {
    if (!isFocused || isHealthy) return;
    const frame = requestAnimationFrame(() => reportAnchor());
    return () => cancelAnimationFrame(frame);
  }, [isFocused, isHealthy, reportAnchor]);

  // Leaving the screen closes the message, so it never jumps to the next screen's badge.
  useEffect(() => {
    if (!isFocused) return;
    return close;
  }, [isFocused, close]);

  if (isHealthy) return null;

  return (
    <Animated.View entering={FadeIn} exiting={FadeOut}>
      <Pressable
        ref={ref}
        onLayout={isFocused ? () => reportAnchor() : undefined}
        onPress={() => reportAnchor(() => open(TAPPED_OPEN_MS))}
        hitSlop={BADGE_HIT_SLOP}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Service issue, show details"
      >
        <StatusIcon open={false} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    width: BADGE_BUTTON_SIZE,
    height: BADGE_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
  },
  stroke: {
    position: 'absolute',
    top: BADGE_SIZE / 2,
    left: (BADGE_SIZE - STROKE) / 2,
    width: STROKE,
    borderRadius: STROKE / 2,
  },
});
