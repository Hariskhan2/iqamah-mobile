import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { duration, spring, tabBar } from '@/src/shared/theme/motion';
import { colors } from '@/src/shared/theme/tokens';

type Props = {
  label: string;
};

export function Badge({ label }: Props) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(0);
  useEffect(() => {
    if (!label) {
      scale.value = withTiming(0, { duration: reduced ? 0 : duration.fast });
      return;
    }
    scale.value = reduced ? 1 : withSequence(withSpring(tabBar.badgeOvershoot, spring.default), withSpring(1, spring.default));
  }, [label, reduced, scale]);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  if (!label) return null;
  return (
    <Animated.View style={motion} className="min-h-11 items-center justify-center rounded-full bg-primary px-3 dark:bg-primary-dark">
      <Animated.Text style={{ color: colors.white }} className="font-jakarta-medium text-sm">
        {label}
      </Animated.Text>
    </Animated.View>
  );
}
