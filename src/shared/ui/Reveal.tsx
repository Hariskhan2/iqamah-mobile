import { useEffect, type ReactNode } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { duration, easing } from '@/src/shared/theme/motion';

type Props = {
  children: ReactNode;
  delay?: number;
};

export function Reveal({ children, delay = 0 }: Props) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(reduced ? 1 : 0);
  const y = useSharedValue(reduced ? 0 : 10);
  useEffect(() => {
    const motion = { duration: reduced ? 0 : duration.base, easing: easing.out };
    opacity.value = withDelay(reduced ? 0 : delay, withTiming(1, motion));
    y.value = withDelay(reduced ? 0 : delay, withTiming(0, motion));
  }, [delay, opacity, reduced, y]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: y.value }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
