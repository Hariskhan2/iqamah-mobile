import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Magnetometer } from 'expo-sensors';
import { useTranslation } from 'react-i18next';
import { usePlaceStore } from '@/src/location/place-store';
import { headingDelta, normalizedBearing, qiblaBearing } from '@/src/qibla/bearing';
import { haptic } from '@/src/shared/haptics';
import { duration, easing } from '@/src/shared/theme/motion';
import { colors } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

export default function QiblaScreen() {
  const { t } = useTranslation();
  const place = usePlaceStore((state) => state.place);
  const reduced = useReducedMotion();
  const rotation = useSharedValue(0);
  const [aligned, setAligned] = useState(false);
  const [bearing, setBearing] = useState<number | null>(null);

  useEffect(() => {
    const located = place;
    if (!located) {
      setBearing(null);
      return;
    }
    const latitude = located.lat;
    const longitude = located.lng;
    let subscription: { remove: () => void } | null = null;
    let filtered = 0;
    let started = false;
    let announced = false;

    function start() {
      Magnetometer.setUpdateInterval(200);
      subscription = Magnetometer.addListener((reading) => {
        const degrees = (Math.atan2(reading.y, reading.x) * 180) / Math.PI;
        const heading = (degrees + 360) % 360;
        filtered = started ? filtered + 0.15 * headingDelta(heading, filtered) : heading;
        started = true;
        const target = normalizedBearing(qiblaBearing(latitude, longitude));
        const smoothed = (filtered + 360) % 360;
        const delta = headingDelta(target, smoothed);
        const step = headingDelta(delta, rotation.value);
        rotation.value = withTiming(rotation.value + step, {
          duration: reduced ? 0 : duration.fast,
          easing: easing.out,
        });
        const facing = Math.abs(delta) <= 3;
        if (facing && !announced) {
          announced = true;
          haptic('success');
        }
        if (!facing) announced = false;
        setBearing((current) => (current === target ? current : target));
        setAligned((current) => (current === facing ? current : facing));
      });
    }

    function stop() {
      subscription?.remove();
      subscription = null;
    }

    start();
    const appState = AppState.addEventListener('change', (state) => {
      stop();
      if (state === 'active') start();
    });
    return () => {
      stop();
      appState.remove();
    };
  }, [place, reduced, rotation]);

  const arrow = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View style={styles.screen}>
      <AppText variant="title" accessibilityRole="header">
        {t('tabs.qibla')}
      </AppText>
      {bearing === null ? (
        <AppText style={styles.body}>{t('qibla.needPlace')}</AppText>
      ) : (
        <View style={styles.compass}>
          <Animated.View style={[styles.arrow, arrow]} />
          <AppText accessibilityLiveRegion="polite" numeric style={{ color: aligned ? colors.verifiedText : colors.ink }}>
            {Math.round(bearing)}° · {aligned ? t('qibla.aligned') : t('qibla.turn')}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand, padding: 20, paddingTop: 64, gap: 24 },
  body: { color: colors.muted },
  compass: { alignItems: 'center', gap: 24 },
  arrow: {
    width: 8,
    height: 160,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
});
