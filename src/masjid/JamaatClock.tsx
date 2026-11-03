import { memo, useEffect, useRef, useState } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { duration } from '@/src/shared/theme/motion';
import { AppText } from '@/src/shared/ui/AppText';
import { minutesUntilNext, nextPrayerName } from './countdown';

type Props = {
  timezone: string;
  times: { prayer: string; jamaatTime: string | null }[];
  onUpcoming: (prayer: string | null) => void;
};

export const JamaatClock = memo(function JamaatClock({ timezone, times, onUpcoming }: Props) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  const report = useRef(onUpcoming);
  report.current = onUpcoming;
  const [now, setNow] = useState(() => new Date());
  const [label, setLabel] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const remaining = minutesUntilNext(timezone, times, now);
    const next = remaining === null ? null : nextPrayerName(timezone, times, now);
    report.current(next);
    const text = remaining === null ? '' : remaining === 0 ? t('detail.now') : `${remaining} ${t('detail.countdown')}`;
    if (text === label) return;
    if (!reduced && label) {
      opacity.value = withSequence(
        withTiming(0.2, { duration: duration.instant }),
        withTiming(1, { duration: duration.fast }),
      );
    }
    setLabel(text);
  }, [label, now, opacity, reduced, t, times, timezone]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  if (!label) return null;
  return (
    <Animated.View style={fade}>
      <AppText numeric variant="title" accessibilityLiveRegion="polite">
        {label}
      </AppText>
    </Animated.View>
  );
});
