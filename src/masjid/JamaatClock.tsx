import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { duration, spring, tabBar } from '@/src/shared/theme/motion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING = 70;
const RING_CIRC = 2 * Math.PI * RING;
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
  const shift = useSharedValue(0);
  const pulse = useSharedValue(1);
  const dash = useSharedValue(RING_CIRC);
  const drawn = useRef(false);
  const nowPulse = useRef(false);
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
      shift.value = tabBar.welcomeTravel;
      shift.value = withTiming(0, { duration: duration.fast });
      opacity.value = withSequence(withTiming(0.2, { duration: duration.instant }), withTiming(1, { duration: duration.fast }));
    }
    if (nextRemaining === 0 && !nowPulse.current) {
      nowPulse.current = true;
      if (!reduced) pulse.value = withSequence(withSpring(tabBar.badgeOvershoot, spring.default), withSpring(1, spring.default));
    }
    if (nextRemaining !== 0) nowPulse.current = false;
    setRemaining(nextRemaining);
  }, [now, opacity, pulse, reduced, remaining, shift, times, timezone]);

  const progress = remaining === null ? 0 : Math.max(0, Math.min(1, 1 - remaining / 90));
  useEffect(() => {
    const next = RING_CIRC * (1 - progress);
    if (!drawn.current || reduced) {
      dash.value = next;
      drawn.current = remaining !== null;
      return;
    }
    dash.value = withTiming(next, { duration: duration.base });
  }, [dash, progress, reduced, remaining]);
  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: dash.value }));
  const fade = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: shift.value }],
  }));
  const beat = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <Animated.View style={[styles.wrap, beat]} accessibilityRole="timer">
      <Svg width={168} height={168}>
        <Circle cx={84} cy={84} r={RING} stroke={palette.line} strokeWidth={10} fill={palette.white} />
        <AnimatedCircle
          cx={84}
          cy={84}
          r={RING}
          stroke={palette.primary}
          strokeWidth={10}
          fill="none"
          strokeDasharray={`${RING_CIRC} ${RING_CIRC}`}
          animatedProps={ringProps}
          strokeLinecap="round"
          rotation={-90}
          originX={84}
          originY={84}
        />
      </Svg>
      <View style={styles.clip}>
      <Animated.View style={[styles.label, fade]}>
        <AppText numeric variant="title" accessibilityLiveRegion="polite">
          {remaining === null ? '—' : remaining === 0 ? t('detail.now') : String(remaining)}
        </AppText>
        {remaining !== null && remaining > 0 ? <AppText style={{ color: palette.muted }}>{t('detail.countdown')}</AppText> : null}
      </Animated.View>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  wrap: { alignSelf: 'center', width: 168, height: 168, alignItems: 'center', justifyContent: 'center' },
  clip: { position: 'absolute', height: 56, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  label: { alignItems: 'center' },
});
