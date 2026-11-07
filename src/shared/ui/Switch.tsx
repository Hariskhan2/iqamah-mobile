import { useEffect } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { haptic } from '@/src/shared/haptics';
import { spring } from '@/src/shared/theme/motion';
import { colors } from '@/src/shared/theme/tokens';

type Props = {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
};

export function Switch({ label, value, onChange }: Props) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    progress.value = reduced ? (value ? 1 : 0) : withSpring(value ? 1 : 0, spring.default);
  }, [progress, reduced, value]);
  const direction = I18nManager.isRTL ? -1 : 1;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: progress.value * 20 * direction }] }));
  const fill = useAnimatedStyle(() => ({ opacity: progress.value }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        haptic('light');
        onChange(!value);
      }}
      className="min-h-11 min-w-11 justify-center"
    >
      <View className="h-8 w-[52px] justify-center rounded-full bg-muted px-1 dark:bg-muted-dark">
        <Animated.View style={fill} className="absolute inset-0 rounded-full bg-primary dark:bg-primary-dark" />
        <Animated.View style={[{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white }, thumb]} />
      </View>
    </Pressable>
  );
}
