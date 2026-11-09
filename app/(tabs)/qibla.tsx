import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Magnetometer } from 'expo-sensors';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { useTranslation } from 'react-i18next';
import { readDeviceLocation } from '@/src/location/device-location';
import { searchPlaces, type GeocodeHit } from '@/src/location/nominatim';
import { usePlaceStore } from '@/src/location/place-store';
import { headingDelta, kaabaDistanceM, normalizedBearing, qiblaBearing } from '@/src/qibla/bearing';
import { writeMeta } from '@/src/saved/cache';
import { track } from '@/src/shared/analytics';
import { formatDistance } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { buttonLayout, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { haptic } from '@/src/shared/haptics';
import { duration, easing, tabBar } from '@/src/shared/theme/motion';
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
  const setPlace = usePlaceStore((state) => state.setPlace);
  const unit = usePrefsStore((state) => state.unit);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<GeocodeHit[]>([]);
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const rotation = useSharedValue(0);
  const [aligned, setAligned] = useState(false);
  const [bearing, setBearing] = useState<number | null>(null);
  const [weak, setWeak] = useState(false);
  const glow = useSharedValue(0);
  const glowScale = useSharedValue(1);
  const city = useRef<TextInputInstance>(null);
  const cityY = useSharedValue(0);
  const pre = useSharedValue(1);
  const [leaving, setLeaving] = useState(false);
  const { height: keyboard } = useReanimatedKeyboardAnimation();
  const cityStyle = useAnimatedStyle(() => ({ transform: [{ translateY: cityY.value + keyboard.value }] }));
  const preStyle = useAnimatedStyle(() => ({
    opacity: pre.value,
    transform: [{ scale: 0.4 + pre.value * 0.6 }],
  }));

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
          void track('qibla_aligned');
          if (!reduced) {
            glowScale.value = withSequence(
              withTiming(1.06, { duration: duration.fast }),
              withTiming(1, { duration: duration.base }),
            );
          }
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

  async function useLocation() {
    setNotice(null);
    const result = await readDeviceLocation();
    if (!result.ok) {
      void track('location_deny');
      setNotice(t('nearby.permissionDenied'));
      cityY.value = tabBar.welcomeTravel;
      cityY.value = reduced ? 0 : withTiming(0, { duration: duration.base, easing: easing.out });
      setTimeout(() => city.current?.focus(), reduced ? 0 : duration.fast);
      return;
    }
    void track('location_allow');
    const next = { lat: result.lat, lng: result.lng, label: t('nearby.yourLocation') };
    setLeaving(true);
    pre.value = reduced ? 0 : withTiming(0, { duration: duration.slow, easing: easing.in });
    setPlace(next);
    await writeMeta('place', JSON.stringify(next));
    if (!reduced) await new Promise((resolve) => setTimeout(resolve, duration.slow));
    setLeaving(false);
  }

  async function chooseCity(hit: GeocodeHit) {
    setPlace(hit);
    setHits([]);
    await writeMeta('place', JSON.stringify(hit));
  }

  const arrow = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  const ring = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ scale: glowScale.value }] }));
  const halo = useAnimatedStyle(() => ({ opacity: glow.value * 0.45, transform: [{ scale: glowScale.value }] }));

  return (
    <View style={[styles.screen, insets, { backgroundColor: palette.sand }]}>
      <Reveal>
        <AppText variant="title" accessibilityRole="header">
          {t('tabs.qibla')}
        </AppText>
      </Reveal>
      {place ? (
        <FadeIn>
          <View style={styles.compass}>
            <Animated.View pointerEvents="none" style={[styles.halo, { backgroundColor: palette.verifiedBg }, halo]} />
            <Animated.View pointerEvents="none" style={[styles.glow, { borderColor: palette.verifiedText }, ring]} />
            <Animated.View style={arrow}>
              <CompassFace />
            </Animated.View>
            <AppText accessibilityLiveRegion="polite" numeric style={{ color: aligned ? palette.verifiedText : palette.ink }}>
              {bearing === null ? '' : `${Math.round(bearing)}° · ${aligned ? t('qibla.aligned') : t('qibla.turn')}`}
            </AppText>
            <AppText numeric style={{ color: palette.muted }}>
              {t('qibla.away', { distance: formatDistance(kaabaDistanceM(place.lat, place.lng), unit) })}
            </AppText>
            {weak ? <AppText style={[styles.body, { color: palette.muted }]}>{t('qibla.calibrate')}</AppText> : null}
          </View>
        </FadeIn>
      ) : null}
      {!place || leaving ? (
        <Reveal delay={60}>
          <Animated.View pointerEvents={place ? 'none' : 'auto'} style={[styles.stack, place ? styles.overlay : null, preStyle]}>
            <CompassFace />
            <AppText style={[styles.body, { color: palette.muted }]}>{t('nearby.why')}</AppText>
            {notice ? <AppText style={[styles.body, { color: palette.muted }]}>{notice}</AppText> : null}
            <Pressable accessibilityRole="button" onPress={() => void useLocation()} style={({ pressed }) => [styles.button, { backgroundColor: palette.primary }, pressed && styles.pressed]}>
              <AppText style={{ color: palette.onPrimary }}>{t('nearby.useLocation')}</AppText>
            </Pressable>
            <Animated.View style={cityStyle}>
            <TextInput
              ref={city}
              accessibilityLabel={t('nearby.searchPlaceholder')}
              placeholder={t('nearby.searchPlaceholder')}
              placeholderTextColor={palette.muted}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => {
                void track('city_search');
                void searchPlaces(query).then(setHits);
              }}
              returnKeyType="search"
              style={[styles.input, { color: palette.ink, borderColor: palette.line, backgroundColor: palette.white }]}
            />
            </Animated.View>
            {hits.map((hit) => (
              <Pressable key={`${hit.lat},${hit.lng}`} accessibilityRole="button" onPress={() => void chooseCity(hit)} style={[styles.button, { backgroundColor: palette.white, borderColor: palette.line, borderWidth: 1 }]}>
                <AppText numberOfLines={2}>{hit.label}</AppText>
              </Pressable>
            ))}
          </Animated.View>
        </Reveal>
      ) : null}
    </View>
  );
}

function FadeIn({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    opacity.value = reduced ? 1 : withTiming(1, { duration: duration.slow, easing: easing.out });
  }, [opacity, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, gap: 24 },
  body: { textAlign: 'center', fontSize: 15, lineHeight: 22 },
  compass: { alignItems: 'center', gap: 24 },
  stack: { alignItems: 'center', gap: 16 },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  halo: {
    position: 'absolute',
    top: -6,
    width: 264,
    height: 264,
    borderRadius: 132,
  },
  glow: {
    position: 'absolute',
    top: 8,
    width: 236,
    height: 236,
    borderRadius: 118,
    borderWidth: 10,
  },
  input: { minHeight: touchTarget, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, fontFamily: fonts.jakarta, fontSize: 16, alignSelf: 'stretch' },
  button: {
    minHeight: buttonLayout.minHeight,
    paddingVertical: buttonLayout.paddingVertical,
    paddingHorizontal: buttonLayout.paddingHorizontal,
    alignSelf: 'stretch',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.98 }] },
});
