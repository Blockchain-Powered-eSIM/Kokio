// The start-up screen: the pills drop in, "Kokio" rises in letter by letter, and once the app is ready and the
// intro has finished, it fades out. The native splash should be the plain background colour with no logo, so
// handing over to the intro (which starts with the pills off screen) shows no jump.
import React, { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { INTRO_SHOWN_KEY } from '@/lib/storage/keys';
import { logger } from '@/lib/logger';
import { KokioLoader } from './kokio-loader';

// Same as the native splash background in app.config.js, so the hand-over shows no flash.
const SPLASH_BACKGROUND = '#242427';
const WORDMARK_COLOR = '#FBF4EA';
const SHADOW_ON_DARK = 'rgba(0,0,0,0.55)';
const LETTER_DELAY_MS = 1550;
const LETTER_STAGGER_MS = 60;
const EXIT_MS = 380;

export type KokioSplashProps = {
  /** Set when the app is ready; the splash fades out once the intro (if any) has also finished. */
  ready: boolean;
  /** Play the drop-in intro. Without it the pills loop and the wordmark is already in place. */
  intro?: boolean;
  onFinish?: () => void;
  background?: string;
  /** Colour of the "Kokio" wordmark. Light by default, for the dark background. */
  textColor?: string;
  /** Ground shadow under the pills. */
  shadowColor?: string;
  size?: number;
  /** null hides the wordmark. */
  wordmark?: string | null;
  wordmarkStyle?: StyleProp<TextStyle>;
};

/** Full-screen start-up intro with the Kokio mascot. */
export function KokioSplash({
  ready,
  intro = true,
  onFinish,
  background = SPLASH_BACKGROUND,
  textColor = WORDMARK_COLOR,
  shadowColor = SHADOW_ON_DARK,
  size = 150,
  wordmark = 'Kokio',
  wordmarkStyle,
}: KokioSplashProps) {
  const [introDone, setIntroDone] = useState(!intro);
  const [exit] = useState(() => new Animated.Value(0));
  // One animated value per letter, created once, so each letter can rise in on its own beat. Already in place
  // when there is no intro.
  const [letters] = useState(() =>
    [...(wordmark ?? '')].map((ch) => ({ ch, value: new Animated.Value(intro ? 0 : 1) })),
  );
  const notifyFinish = useEffectEvent(() => onFinish?.());

  useEffect(() => {
    if (!intro) return;
    Animated.stagger(
      LETTER_STAGGER_MS,
      letters.map(({ value }) =>
        Animated.timing(value, {
          toValue: 1,
          duration: 500,
          delay: LETTER_DELAY_MS,
          easing: Easing.bezier(0.2, 0.9, 0.3, 1.3),
          useNativeDriver: true,
        }),
      ),
    ).start();
  }, [intro, letters]);

  useEffect(() => {
    if (!ready || !introDone) return;
    Animated.timing(exit, { toValue: 1, duration: EXIT_MS, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
      ({ finished }) => finished && notifyFinish(),
    );
  }, [ready, introDone, exit]);

  return (
    <Animated.View
      pointerEvents={ready && introDone ? 'none' : 'auto'}
      style={[
        StyleSheet.absoluteFill,
        styles.center,
        { backgroundColor: background, opacity: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
      ]}
    >
      <Animated.View
        style={[styles.center, { transform: [{ scale: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }] }]}
      >
        <KokioLoader size={size} intro={intro} onIntroEnd={() => setIntroDone(true)} shadowColor={shadowColor} />
        {letters.length > 0 && (
          <View style={[styles.row, { marginTop: size * 0.12 }]} accessible accessibilityLabel={wordmark ?? undefined}>
            {letters.map(({ ch, value }, i) => (
              <Animated.Text
                key={`${ch}-${i}`}
                style={[
                  styles.wordmark,
                  { fontSize: size * 0.23, lineHeight: size * 0.3, color: textColor },
                  wordmarkStyle,
                  {
                    opacity: value,
                    transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
                  },
                ]}
              >
                {ch}
              </Animated.Text>
            ))}
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Whether the start-up intro has already played on this install. null until storage is read. The flag is
 * wiped with the app, so a reinstall plays the intro again.
 */
export function useIntroShown(): { introShown: boolean | null; markIntroShown: () => void } {
  const [introShown, setIntroShown] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(INTRO_SHOWN_KEY)
      .then((value) => setIntroShown(value === '1'))
      .catch((err) => {
        logger.error('INTRO_SHOWN_READ_FAILED', { err });
        // Better to skip the intro than hold up start-up.
        setIntroShown(true);
      });
  }, []);

  const markIntroShown = useCallback(() => {
    AsyncStorage.setItem(INTRO_SHOWN_KEY, '1').catch((err) => logger.error('INTRO_SHOWN_SAVE_FAILED', { err }));
  }, []);

  return { introShown, markIntroShown };
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  wordmark: { fontFamily: 'Lexend-SemiBold' },
});
