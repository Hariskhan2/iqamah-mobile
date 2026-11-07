import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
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
  return (
    <Animated.View style={press}>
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
        className="min-h-11 items-center justify-center overflow-hidden rounded-full px-4"
      >
        <Animated.View style={pill} className="absolute inset-0 rounded-full bg-pill dark:bg-pill-dark" />
        <Text className="font-jakarta-medium text-sm text-ink dark:text-ink-dark">{label}</Text>
      </Pressable>
    </Animated.View>
  );
}
