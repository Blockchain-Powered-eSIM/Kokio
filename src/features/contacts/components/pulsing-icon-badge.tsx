import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useColors } from "@/hooks/use-colors";

const styles = StyleSheet.create({
  iconWrap: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconRing: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 999,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// A soft, endlessly-breathing ring behind the camera icon - the one bit of
// "cool" motion this popup gets, since everything else about it is a plain
// permission dialog.
export function PulsingIconBadge({ iconName, color }: { iconName: keyof typeof Ionicons.glyphMap; color: string }) {
  const colors = useColors();
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.25, { duration: 900 }),
        withTiming(1, { duration: 900 }),
      ),
      -1,
      true,
    );
  }, [pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 2 - pulse.value,
  }));

  return (
    <View style={styles.iconWrap}>
      <Animated.View style={[styles.iconRing, ringStyle, { backgroundColor: color }]} />
      <View style={[styles.iconBadge, { backgroundColor: color }]}>
        <Ionicons name={iconName} size={26} color={colors.primaryForeground} />
      </View>
    </View>
  );
}
