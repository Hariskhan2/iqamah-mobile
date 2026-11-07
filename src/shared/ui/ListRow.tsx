import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { duration, tabBar } from '@/src/shared/theme/motion';
import { CrossFadeText } from '@/src/shared/ui/CrossFadeText';

type Props = {
  title: string;
  summary?: string;
  onPress?: () => void;
  trailing?: ReactNode;
  className?: string;
};

export function ListRow({ title, summary, onPress, trailing, className = 'py-2' }: Props) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={motion}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={summary ? `${title}. ${summary}` : title}
        disabled={!onPress}
        onPress={onPress}
        onPressIn={() => {
          if (!onPress) return;
          scale.value = withTiming(reduced ? 1 : tabBar.cardPress, { duration: reduced ? 0 : duration.instant });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, { duration: reduced ? 0 : duration.instant });
        }}
        className={`min-h-11 flex-row items-center justify-between gap-3 ${className}`}
      >
        <View className="flex-1">
          <Text className="font-jakarta-medium text-base text-ink dark:text-ink-dark">{title}</Text>
          {summary ? <CrossFadeText text={summary} /> : null}
        </View>
        {trailing}
      </Pressable>
    </Animated.View>
  );
}
