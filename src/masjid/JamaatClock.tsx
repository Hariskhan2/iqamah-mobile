import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { duration } from '@/src/shared/theme/motion';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { minutesUntilNext, nextPrayerName } from './countdown';

type Props = {
  timezone: string;
  times: { prayer: string; jamaatTime: string | null }[];
  onUpcoming: (prayer: string | null) => void;
};

export const JamaatClock = memo(function JamaatClock({ timezone, times, onUpcoming }: Props) {
  const { t } = useTranslation();
  const palette = useColors();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  const report = useRef(onUpcoming);
  report.current = onUpcoming;
  const [now, setNow] = useState(() => new Date());
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const nextRemaining = minutesUntilNext(timezone, times, now);
    const next = nextRemaining === null ? null : nextPrayerName(timezone, times, now);
    report.current(next);
    if (nextRemaining === remaining) return;
    if (!reduced && remaining !== null) {
      opacity.value = withSequence(
        withTiming(0.2, { duration: duration.instant }),
        withTiming(1, { duration: duration.fast }),
      );
    }
    setRemaining(nextRemaining);
  }, [now, opacity, reduced, remaining, times, timezone]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const progress = remaining === null ? 0 : Math.max(0, Math.min(1, 1 - remaining / 90));
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  return (
    <View style={styles.wrap} accessibilityRole="timer">
      <Svg width={168} height={168}>
        <Circle cx={84} cy={84} r={radius} stroke={palette.line} strokeWidth={10} fill={palette.white} />
        <Circle
          cx={84}
          cy={84}
          r={radius}
          stroke={palette.primary}
          strokeWidth={10}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - progress)}
          strokeLinecap="round"
          rotation={-90}
          originX={84}
          originY={84}
        />
      </Svg>
      <Animated.View style={[styles.label, fade]}>
        <AppText numeric variant="title" accessibilityLiveRegion="polite">
          {remaining === null ? '—' : remaining === 0 ? t('detail.now') : String(remaining)}
        </AppText>
        {remaining !== null && remaining > 0 ? <AppText style={{ color: palette.muted }}>{t('detail.countdown')}</AppText> : null}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { alignSelf: 'center', width: 168, height: 168, alignItems: 'center', justifyContent: 'center' },
  label: { position: 'absolute', alignItems: 'center' },
});
