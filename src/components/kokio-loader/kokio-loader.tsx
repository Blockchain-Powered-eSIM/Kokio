// The Kokio mascot as a loader: the two pills take turns hopping and blink. Core Animated only, every
// animation on the native driver. With reduced motion the pills stand still and only blink.
import React, { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import {
  BLINK, BLINK_MS, BOX_H, BOX_W, EYE_R, GROUND_Y, INTRO, INTRO_MS, KOKIO_COLORS, LEAN_DEG, LOOP_MS,
  L_HOP, L_LOOKX, L_LOOKY, L_SHO, L_SHS, L_SX, L_SY, ORANGE, YELLOW, type PillDef, type Stops,
} from './keyframes';

type AnimNumber = Animated.AnimatedInterpolation<number> | number;
type AnimAngle = Animated.AnimatedInterpolation<string> | string;
type Driver = Animated.Value | Animated.AnimatedInterpolation<number>;

type Motion = {
  hop: AnimNumber;
  rot: AnimAngle;
  sx: AnimNumber;
  sy: AnimNumber;
  lookX: AnimNumber;
  lookY: AnimNumber;
  blink: AnimNumber;
  shScale: AnimNumber;
  shOpacity: AnimNumber;
};

// Both kinds of driver interpolate the same way, but TypeScript cannot call a method on a union of the two.
const asValue = (v: Driver) => v as Animated.Value;

const kf = (v: Driver, stops: Stops, mul = 1) =>
  asValue(v).interpolate<number>({
    inputRange: stops.map((s) => s[0]),
    outputRange: stops.map((s) => s[1] * mul),
    extrapolate: 'clamp',
  });
const kfDeg = (v: Driver, stops: Stops) =>
  asValue(v).interpolate<string>({
    inputRange: stops.map((s) => s[0]),
    outputRange: stops.map((s) => `${s[1]}deg`),
    extrapolate: 'clamp',
  });
// Shifts a 0 → 1 looping value by `offset` of a cycle, so the second pill moves half a beat after the first.
const phase = (v: Animated.Value, offset: number) =>
  v.interpolate({ inputRange: [0, 1 - offset, 1 - offset + 0.0001, 1], outputRange: [offset, 1, 0, offset] });

function Pill({ def, k, m, shadowColor }: { def: PillDef; k: number; m: Motion; shadowColor: string }) {
  const w = def.w * k;
  const h = def.h * k;
  const shW = def.shadowRx * 2 * k;
  const shH = Math.max(1, 14 * k);
  return (
    <>
      <Animated.View
        style={{
          position: 'absolute',
          left: def.shadowX * k - shW / 2,
          top: GROUND_Y * k - shH / 2,
          width: shW,
          height: shH,
          borderRadius: shH / 2,
          backgroundColor: shadowColor,
          opacity: m.shOpacity,
          transform: [{ scaleX: m.shScale }, { scaleY: m.shScale }],
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          left: def.x * k,
          top: def.y * k,
          width: w,
          height: h,
          borderRadius: w / 2,
          backgroundColor: def.color,
          // Every transform pivots around the bottom centre of the pill.
          transform: [
            { translateY: m.hop },
            { translateY: h / 2 },
            { rotate: m.rot },
            { scaleX: m.sx },
            { scaleY: m.sy },
            { translateY: -h / 2 },
          ],
        }}
      >
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: m.lookX }, { translateY: m.lookY }] }]}>
          {def.eyes.map(([ex, ey]) => (
            <Animated.View
              key={`${ex}-${ey}`}
              style={{
                position: 'absolute',
                left: (ex - EYE_R - def.x) * k,
                top: (ey - EYE_R - def.y) * k,
                width: EYE_R * 2 * k,
                height: EYE_R * 2 * k,
                borderRadius: EYE_R * k,
                backgroundColor: KOKIO_COLORS.eye,
                transform: [{ scaleY: m.blink }],
              }}
            />
          ))}
        </Animated.View>
      </Animated.View>
    </>
  );
}

export type KokioLoaderProps = {
  /** Width in pt; the height is size * 1.05. Below about 24 the eyes are smaller than a pixel. */
  size?: number;
  /** Play the 2.4 s drop-in intro before looping. */
  intro?: boolean;
  onIntroEnd?: () => void;
  /** Ground shadow colour. Use 'transparent' on dark overlays. */
  shadowColor?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** The Kokio mascot as a loading indicator. */
export function KokioLoader({
  size = 64,
  intro = false,
  onIntroEnd,
  shadowColor = 'rgba(80,40,10,0.16)',
  style,
  accessibilityLabel = 'Loading',
}: KokioLoaderProps) {
  const k = size / BOX_W;
  const reduce = useReducedMotion();
  const [introDone, setIntroDone] = useState(!intro);
  // With reduced motion the intro is skipped: the pills just stand there.
  const playingIntro = !introDone && !reduce;
  const [introProgress] = useState(() => new Animated.Value(0));
  const [hop] = useState(() => new Animated.Value(0));
  const [blink] = useState(() => new Animated.Value(0));
  const notifyIntroEnd = useEffectEvent(() => onIntroEnd?.());

  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(blink, { toValue: 1, duration: BLINK_MS, easing: Easing.linear, useNativeDriver: true }),
    );
    anim.start();
    return () => anim.stop();
  }, [blink]);

  // Reduced motion skips the intro, so tell the caller it is over straight away.
  useEffect(() => {
    if (!introDone && reduce) notifyIntroEnd();
  }, [introDone, reduce]);

  useEffect(() => {
    if (playingIntro) {
      introProgress.setValue(0);
      const anim = Animated.timing(introProgress, { toValue: 1, duration: INTRO_MS, easing: Easing.linear, useNativeDriver: true });
      anim.start(({ finished }) => {
        if (!finished) return;
        setIntroDone(true);
        notifyIntroEnd();
      });
      return () => anim.stop();
    }
    if (reduce) return;
    hop.setValue(0);
    const anim = Animated.loop(
      Animated.timing(hop, { toValue: 1, duration: LOOP_MS, easing: Easing.linear, useNativeDriver: true }),
    );
    anim.start();
    return () => anim.stop();
  }, [playingIntro, reduce, introProgress, hop]);

  const [yellow, orange] = useMemo<[Motion, Motion]>(() => {
    const blinkY = kf(blink, BLINK);
    const blinkO = kf(phase(blink, 0.36), BLINK);
    if (playingIntro) {
      const s = introProgress;
      return [
        { hop: kf(s, INTRO.yHop, k), rot: kfDeg(s, INTRO.yRot), sx: kf(s, INTRO.ySx), sy: kf(s, INTRO.ySy), lookX: kf(s, INTRO.yLookX, k), lookY: kf(s, INTRO.yLookY, k), blink: kf(s, INTRO.yBlink), shScale: kf(s, INTRO.yShS), shOpacity: kf(s, INTRO.yShO) },
        { hop: kf(s, INTRO.oHop, k), rot: kfDeg(s, INTRO.oRot), sx: kf(s, INTRO.oSx), sy: kf(s, INTRO.oSy), lookX: kf(s, INTRO.oLookX, k), lookY: kf(s, INTRO.oLookY, k), blink: kf(s, INTRO.oBlink), shScale: kf(s, INTRO.oShS), shOpacity: kf(s, INTRO.oShO) },
      ];
    }
    if (reduce) {
      const still = { hop: 0, sx: 1, sy: 1, lookY: 0, shScale: 1, shOpacity: 1 };
      return [
        { ...still, rot: `${LEAN_DEG}deg`, lookX: 4 * k, blink: blinkY },
        { ...still, rot: '0deg', lookX: -4 * k, blink: blinkO },
      ];
    }
    const hopO = phase(hop, 0.5);
    return [
      { hop: kf(hop, L_HOP, k), rot: `${LEAN_DEG}deg`, sx: kf(hop, L_SX), sy: kf(hop, L_SY), lookX: kf(hop, L_LOOKX, k), lookY: kf(hop, L_LOOKY, k), blink: blinkY, shScale: kf(hop, L_SHS), shOpacity: kf(hop, L_SHO) },
      { hop: kf(hopO, L_HOP, k), rot: '0deg', sx: kf(hopO, L_SX), sy: kf(hopO, L_SY), lookX: kf(hopO, L_LOOKX, -k), lookY: kf(hopO, L_LOOKY, k), blink: blinkO, shScale: kf(hopO, L_SHS), shOpacity: kf(hopO, L_SHO) },
    ];
  }, [playingIntro, reduce, k, introProgress, hop, blink]);

  return (
    <View
      style={[{ width: size, height: BOX_H * k }, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
    >
      <Pill def={ORANGE} k={k} m={orange} shadowColor={shadowColor} />
      <Pill def={YELLOW} k={k} m={yellow} shadowColor={shadowColor} />
    </View>
  );
}
