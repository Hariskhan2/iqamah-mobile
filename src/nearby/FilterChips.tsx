import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { formatDistance } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { duration } from '@/src/shared/theme/motion';
import { fonts, touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';

type Props = {
  radiusM: number;
  soon: boolean;
  verified: boolean;
  onWithin: () => void;
  onSoon: () => void;
  onVerified: () => void;
};

export function FilterChips({ radiusM, soon, verified, onWithin, onSoon, onVerified }: Props) {
  const { t } = useTranslation();
  const palette = useColors();
  const unit = usePrefsStore((state) => state.unit);
  const within = t('nearby.within', { distance: formatDistance(radiusM, unit) });
  return (
    <>
      <Chip label={within} selected onPress={onWithin} />
      <Chip label={t('nearby.soon')} selected={soon} onPress={onSoon} />
      <Chip label={t('nearby.verifiedOnly')} selected={verified} onPress={onVerified} />
    </>
  );

  function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
    const reduced = useReducedMotion();
    const progress = useSharedValue(selected ? 1 : 0);
    useEffect(() => {
      progress.value = withTiming(selected ? 1 : 0, { duration: reduced ? 0 : duration.fast });
    }, [progress, reduced, selected]);
    const pill = useAnimatedStyle(() => ({
      opacity: progress.value,
      transform: [{ scaleX: 0.86 + progress.value * 0.14 }],
    }));
    const text = useAnimatedStyle(() => ({
      color: interpolateColor(progress.value, [0, 1], [palette.ink, palette.onPrimary]),
    }));
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [styles.chip, pressed && styles.pressed, { backgroundColor: palette.white, borderColor: palette.line }]}
      >
        <Animated.View pointerEvents="none" style={[styles.pill, { backgroundColor: palette.primary }, pill]} />
        <Animated.Text style={[styles.label, text]}>{label}</Animated.Text>
      </Pressable>
    );
  }
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touchTarget,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.98 }] },
  pill: { ...StyleSheet.absoluteFill, borderRadius: 999 },
  label: { fontFamily: fonts.jakartaMedium, fontSize: 14, lineHeight: 20 },
});
