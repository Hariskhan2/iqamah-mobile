import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { duration, easing } from '@/src/shared/theme/motion';

type Option = { value: string; label: string };

type Frame = { x: number; width: number };

type Props = {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
};

export function Segmented({ options, value, onChange }: Props) {
  const reduced = useReducedMotion();
  const frames = useRef<Record<string, Frame>>({});
  const x = useSharedValue(0);
  const shown = useSharedValue(0);
  const [width, setWidth] = useState(0);
  const move = (next: string) => {
    const frame = frames.current[next];
    if (!frame) return;
    const timing = { duration: reduced ? 0 : duration.fast, easing: easing.out };
    x.value = withTiming(frame.x, timing);
    shown.value = withTiming(1, timing);
    setWidth(frame.width);
  };
  useEffect(() => {
    move(value);
  }, [reduced, value]);
  const pill = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateX: x.value }],
  }));
  return (
    <View className="flex-row rounded-full bg-sand p-1 dark:bg-sand-dark">
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: 4, bottom: 4, width, borderRadius: 999 }, pill]}
        className="bg-surface dark:bg-surface-dark"
      />
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            onLayout={(event) => {
              frames.current[option.value] = {
                x: event.nativeEvent.layout.x,
                width: event.nativeEvent.layout.width,
              };
              if (option.value === value) move(option.value);
            }}
            className="min-h-11 flex-1 items-center justify-center px-3"
          >
            <Text className="font-jakarta-medium text-sm text-ink dark:text-ink-dark">{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
