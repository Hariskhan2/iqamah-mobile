import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { duration, easing, tabBar } from '@/src/shared/theme/motion';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

export function Chip({ label, selected, onPress }: Props) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const on = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    on.value = withTiming(selected ? 1 : 0, { duration: reduced ? 0 : duration.fast, easing: easing.out });
  }, [on, reduced, selected]);
  const press = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const pill = useAnimatedStyle(() => ({
    opacity: on.value,
    transform: [{ scaleX: 0.92 + on.value * 0.08 }],
  }));
  const idleLabel = useAnimatedStyle(() => ({ opacity: 1 - on.value }));
  const activeLabel = useAnimatedStyle(() => ({ opacity: on.value }));
  return (
    <Animated.View style={[press, styles.float]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        onPress={onPress}
        onPressIn={() => {
          scale.value = withTiming(reduced ? 1 : tabBar.cardPress, { duration: reduced ? 0 : duration.instant });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, { duration: reduced ? 0 : duration.instant });
        }}
        className="min-h-11 items-center justify-center overflow-hidden rounded-full border border-line bg-surface px-4 dark:border-line-dark dark:bg-surface-dark"
      >
        <Animated.View pointerEvents="none" style={pill} className="absolute inset-0 rounded-full bg-primary dark:bg-primary-dark" />
        <Animated.View style={idleLabel}>
          <Text className="text-center font-jakarta-medium text-sm text-ink dark:text-ink-dark">{label}</Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={activeLabel} className="absolute inset-0 items-center justify-center px-4">
          <Text className="text-center font-jakarta-medium text-sm text-on-primary dark:text-on-primary-dark">{label}</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  float: {
    borderRadius: 999,
    shadowColor: '#12261F',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});
