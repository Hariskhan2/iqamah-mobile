import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { colors } from '@/src/shared/theme/tokens';

export function Skeleton({ lines = 4 }: { lines?: number }) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(reduced ? 1 : 0.45);
  useEffect(() => {
    if (reduced) {
      opacity.value = 1;
      return;
    }
    opacity.value = withRepeat(withTiming(1, { duration: 1200 }), -1, true);
  }, [opacity, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <View accessibilityRole="progressbar" style={styles.stack}>
      {Array.from({ length: lines }, (_, index) => (
        <Animated.View key={index} style={[styles.line, style]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  line: { height: 44, borderRadius: 12, backgroundColor: colors.white },
});