import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { duration, tabBar } from '@/src/shared/theme/motion';
import { buttonLayout } from '@/src/shared/theme/tokens';

type Variant = 'primary' | 'secondary' | 'ghost';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
};

const surface: Record<Variant, string> = {
  primary: 'bg-primary dark:bg-primary-dark',
  secondary: 'border border-line bg-surface dark:border-line-dark dark:bg-surface-dark',
  ghost: 'bg-transparent',
};

const labelColor: Record<Variant, string> = {
  primary: 'text-on-primary dark:text-on-primary-dark',
  secondary: 'text-ink dark:text-ink-dark',
  ghost: 'text-primary dark:text-primary-dark',
};

export function Button({ label, onPress, variant = 'primary', disabled = false }: Props) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={motion}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => {
          scale.value = withTiming(reduced ? 1 : tabBar.cardPress, { duration: reduced ? 0 : duration.instant });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, { duration: reduced ? 0 : duration.instant });
        }}
        style={styles.hit}
        className={`items-center justify-center rounded-card ${surface[variant]} ${disabled ? 'opacity-60' : ''}`}
      >
        <Text style={styles.label} className={`text-center font-jakarta-medium text-base ${labelColor[variant]}`}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hit: {
    minHeight: buttonLayout.minHeight,
    paddingVertical: buttonLayout.paddingVertical,
    paddingHorizontal: buttonLayout.paddingHorizontal,
  },
  label: { lineHeight: 22, includeFontPadding: false, textAlignVertical: 'center' },
});
