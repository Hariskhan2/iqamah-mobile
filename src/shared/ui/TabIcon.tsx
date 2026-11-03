import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { duration, easing, spring, tabBar } from '@/src/shared/theme/motion';
import { AppIcon } from '@/src/shared/ui/AppIcon';

type Name = 'pin' | 'bookmark' | 'compass' | 'sliders';

type Props = {
  name: Name;
  color: string;
  focused: boolean;
  bump?: number;
};

export function TabIcon({ name, color, focused, bump = 0 }: Props) {
  const reduced = useReducedMotion();
  const outline = useSharedValue(focused ? 0 : 1);
  const filled = useSharedValue(focused ? 1 : 0);
  const scale = useSharedValue(1);
  const lift = useSharedValue(focused ? -tabBar.lift : 0);

  useEffect(() => {
    const timing = reduced ? 0 : duration.fast;
    outline.value = withTiming(focused ? 0 : 1, { duration: reduced ? duration.instant : duration.fast });
    filled.value = withTiming(focused ? 1 : 0, { duration: reduced ? duration.instant : duration.fast });
    lift.value = withTiming(focused ? -tabBar.lift : 0, { duration: timing, easing: easing.out });
    if (reduced) {
      scale.value = 1;
      return;
    }
    if (focused) {
      scale.value = withSequence(withSpring(tabBar.iconBounce, spring.default), withSpring(1, spring.default));
    } else {
      scale.value = withTiming(1, { duration: duration.fast, easing: easing.out });
    }
  }, [filled, focused, lift, outline, reduced, scale]);

  useEffect(() => {
    if (!bump || reduced) return;
    scale.value = withSequence(withSpring(tabBar.retapBounce, spring.default), withSpring(1, spring.default));
  }, [bump, reduced, scale]);

  const motion = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { scale: scale.value }],
  }));
  const outlineStyle = useAnimatedStyle(() => ({ opacity: outline.value }));
  const filledStyle = useAnimatedStyle(() => ({ opacity: filled.value }));

  return (
    <Animated.View style={[styles.wrap, motion]}>
      <Animated.View style={outlineStyle}>
        <AppIcon name={name} color={color} filled={false} />
      </Animated.View>
      <Animated.View style={[styles.filled, filledStyle]}>
        <AppIcon name={name} color={color} filled />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 24, height: 24 },
  filled: { position: 'absolute' },
});
