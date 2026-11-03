import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { duration } from '@/src/shared/theme/motion';
import { useColors } from '@/src/shared/theme/useColors';

export function Skeleton({ variant = 'lines' }: { variant?: 'lines' | 'cards' }) {
  const reduced = useReducedMotion();
  const palette = useColors();
  const opacity = useSharedValue(reduced ? 1 : 0.45);
  const count = variant === 'cards' ? 3 : 4;
  useEffect(() => {
    if (reduced) {
      opacity.value = 1;
      return;
    }
    opacity.value = withRepeat(withTiming(1, { duration: duration.shimmer }), -1, true);
  }, [opacity, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <View accessibilityRole="progressbar" style={styles.stack}>
      {Array.from({ length: count }, (_, index) => (
        <Animated.View
          key={index}
          style={[
            variant === 'cards' ? styles.card : styles.line,
            { backgroundColor: palette.white, borderColor: palette.line },
            style,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  line: { height: 44, borderRadius: 12 },
  card: { height: 88, borderRadius: 16, borderWidth: 1 },
});
