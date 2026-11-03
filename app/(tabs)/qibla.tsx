import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Magnetometer } from 'expo-sensors';
import { useTranslation } from 'react-i18next';
import { usePlaceStore } from '@/src/location/place-store';
import { headingDelta, normalizedBearing, qiblaBearing } from '@/src/qibla/bearing';
import { haptic } from '@/src/shared/haptics';
import { duration, easing } from '@/src/shared/theme/motion';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { Reveal } from '@/src/shared/ui/Reveal';
import { CompassFace } from '@/src/qibla/CompassFace';
import { useTabScreenInsets } from '@/src/shared/ui/screenInsets';

export default function QiblaScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useTabScreenInsets();
  const place = usePlaceStore((state) => state.place);
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const rotation = useSharedValue(0);
  const [aligned, setAligned] = useState(false);
  const [bearing, setBearing] = useState<number | null>(null);
  const [weak, setWeak] = useState(false);
  const glow = useSharedValue(0);

  useEffect(() => {
    const located = place;
    if (!located) {
      setBearing(null);
      return;
    }
    if (!focused) return;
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
        const strength = Math.hypot(reading.x, reading.y);
        setWeak(strength < 20);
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
        glow.value = withTiming(facing ? 1 : 0, { duration: reduced ? 0 : duration.base });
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
  }, [focused, glow, place, reduced, rotation]);

  const arrow = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  const ring = useAnimatedStyle(() => ({ opacity: glow.value }));

  return (
    <View style={[styles.screen, insets, { backgroundColor: palette.sand }]}>
      <Reveal>
        <AppText variant="title" accessibilityRole="header">
          {t('tabs.qibla')}
        </AppText>
      </Reveal>
      {bearing === null ? (
        <Reveal delay={60}>
          <View style={styles.stack}>
            <CompassFace />
            <AppText style={[styles.body, { color: palette.muted }]}>{t('qibla.needPlace')}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={t('qibla.openNearby')} onPress={() => router.push('/')} style={({ pressed }) => [styles.button, { backgroundColor: palette.primary }, pressed && styles.pressed]}>
              <AppText style={{ color: palette.onPrimary }}>{t('qibla.openNearby')}</AppText>
            </Pressable>
          </View>
        </Reveal>
      ) : (
        <View style={styles.compass}>
          <Animated.View pointerEvents="none" style={[styles.glow, { borderColor: palette.verifiedBg }, ring]} />
          <Animated.View style={arrow}>
            <CompassFace />
          </Animated.View>
          <AppText accessibilityLiveRegion="polite" numeric style={{ color: aligned ? palette.verifiedText : palette.ink }}>
            {Math.round(bearing)}° · {aligned ? t('qibla.aligned') : t('qibla.turn')}
          </AppText>
          {weak ? <AppText style={[styles.body, { color: palette.muted }]}>{t('qibla.calibrate')}</AppText> : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, gap: 24 },
  body: { textAlign: 'center', fontSize: 15, lineHeight: 22 },
  compass: { alignItems: 'center', gap: 24 },
  stack: { alignItems: 'center', gap: 16 },
  glow: {
    position: 'absolute',
    top: 8,
    width: 236,
    height: 236,
    borderRadius: 118,
    borderWidth: 10,
  },
  button: {
    minHeight: 48,
    alignSelf: 'stretch',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  pressed: { transform: [{ scale: 0.98 }] },
});
