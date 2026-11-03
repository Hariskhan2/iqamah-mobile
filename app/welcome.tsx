import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { readDeviceLocation } from '@/src/location/device-location';
import { searchPlaces, type GeocodeHit } from '@/src/location/nominatim';
import { usePlaceStore, type Place } from '@/src/location/place-store';
import { writeMeta } from '@/src/saved/cache';
import { track } from '@/src/shared/analytics';
import { useOnboarding } from '@/src/shared/onboarding';
import { AppLocale, locales } from '@/src/shared/i18n';
import { languageNames } from '@/src/shared/i18n/languages';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
import { duration, easing, spring, tabBar } from '@/src/shared/theme/motion';
import { fonts, touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { MasjidPin } from '@/src/shared/ui/MasjidPin';

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);
  const setPlace = usePlaceStore((state) => state.setPlace);
  const [picking, setPicking] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<GeocodeHit[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const reduced = useReducedMotion();
  const field = useRef<TextInputInstance>(null);
  const fieldY = useSharedValue<number>(tabBar.welcomeTravel);
  const fade = useSharedValue(1);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const fieldStyle = useAnimatedStyle(() => ({
    opacity: searching ? 1 : 0,
    transform: [{ translateY: fieldY.value }],
  }));

  useEffect(() => {
    void track('welcome_view');
  }, []);

  useEffect(() => {
    if (!searching) return;
    fieldY.value = reduced ? 0 : withTiming(0, { duration: duration.base, easing: easing.out });
    const focus = setTimeout(() => field.current?.focus(), reduced ? 0 : duration.fast);
    return () => clearTimeout(focus);
  }, [fieldY, reduced, searching]);

  async function choose(next: AppLocale) {
    setLocale(next);
    await writeMeta('locale', next);
    setPicking(false);
  }

  async function enter(place: Place) {
    setPlace(place);
    await writeMeta('place', JSON.stringify(place));
    await writeMeta('welcome_done', '1');
    useOnboarding.getState().setSeen(true);
    router.replace('/');
  }

  async function useLocation() {
    setBusy(true);
    setNotice(null);
    const result = await readDeviceLocation();
    setBusy(false);
    if (!result.ok) {
      void track('location_deny');
      setNotice(t('nearby.permissionDenied'));
      setSearching(true);
      return;
    }
    void track('location_allow');
    if (!reduced) {
      setLeaving(true);
      fade.value = withTiming(0, { duration: duration.slow, easing: easing.in });
      await new Promise((resolve) => setTimeout(resolve, duration.slow));
    }
    await enter({ lat: result.lat, lng: result.lng, label: t('nearby.yourLocation') });
  }

  async function onSearch() {
    void track('city_search');
    const next = await searchPlaces(query);
    setHits(next);
    setNotice(next.length === 0 ? t('nearby.noResults') : null);
  }

  return (
    <Animated.View
      onTouchStart={() => setSkipped(true)}
      style={[styles.screen, fadeStyle, { backgroundColor: palette.sand, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}
    >
      <WelcomeArt outer={palette.verifiedBg} inner={palette.white} skipped={skipped} leaving={leaving} />
      <WelcomeCopy skipped={skipped}>
        <AppText variant="title" style={styles.title}>
          {t('welcome.title')}
        </AppText>
        <AppText style={[styles.body, { color: palette.muted }]}>
          {t('welcome.body')}
        </AppText>
      </WelcomeCopy>
      {picking ? (
        <ScrollView style={styles.list}>
          {locales.map((code) => {
            const selected = code === locale;
            return (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => void choose(code)}
                style={[styles.language, { borderColor: palette.line, backgroundColor: selected ? palette.verifiedBg : palette.white }]}
              >
                <AppText>{languageNames[code]}</AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setPicking(true)} style={[styles.language, { borderColor: palette.line, backgroundColor: palette.white }]}>
          <AppText>
            {t('welcome.language')} {languageNames[locale]}
          </AppText>
          <AppText style={{ color: palette.primary }}>{t('welcome.change')}</AppText>
        </Pressable>
      )}
      <View style={styles.spacer} />
      {notice ? <AppText style={[styles.notice, { color: palette.muted }]}>{notice}</AppText> : null}
      {searching ? (
        <Animated.View style={fieldStyle}>
          <View style={[styles.search, { backgroundColor: palette.white, borderColor: palette.line }]}>
            <TextInput
              ref={field}
              accessibilityLabel={t('nearby.searchPlaceholder')}
              placeholder={t('nearby.searchPlaceholder')}
              placeholderTextColor={palette.muted}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => void onSearch()}
              returnKeyType="search"
              style={[styles.input, { color: palette.ink }]}
            />
          </View>
          {hits.map((hit) => (
            <Pressable
              key={`${hit.lat},${hit.lng}`}
              accessibilityRole="button"
              onPress={() => void enter(hit)}
              style={({ pressed }) => [styles.language, pressed && styles.pressed, { borderColor: palette.line, backgroundColor: palette.white }]}
            >
              <AppText numberOfLines={2}>{hit.label}</AppText>
            </Pressable>
          ))}
        </Animated.View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => void useLocation()}
        style={({ pressed }) => [styles.primary, pressed && styles.pressed, { backgroundColor: palette.primary, opacity: busy ? 0.7 : 1 }]}
      >
        <AppText style={{ color: palette.onPrimary }}>{t('nearby.useLocation')}</AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => setSearching(true)}
        style={({ pressed }) => [styles.secondary, pressed && styles.pressed, { borderColor: palette.line }]}
      >
        <AppText>{t('nearby.focusSearch')}</AppText>
      </Pressable>
    </Animated.View>
  );
}

function WelcomeArt({ outer, inner, skipped, leaving }: { outer: string; inner: string; skipped: boolean; leaving: boolean }) {
  const reduced = useReducedMotion();
  const still = reduced || skipped;
  const wide = useSharedValue(still ? 1 : 0);
  const tight = useSharedValue(still ? 1 : 0);
  const pin = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) {
      wide.value = 1;
      tight.value = 1;
      pin.value = 1;
      return;
    }
    wide.value = withTiming(1, { duration: duration.slow, easing: easing.out });
    tight.value = withDelay(duration.stagger * 4, withTiming(1, { duration: duration.slow, easing: easing.out }));
    pin.value = withDelay(duration.fast, withSpring(1, spring.soft));
  }, [pin, still, tight, wide]);
  useEffect(() => {
    if (!leaving) return;
    wide.value = withTiming(0.12, { duration: duration.slow, easing: easing.in });
    tight.value = withTiming(0.12, { duration: duration.slow, easing: easing.in });
    pin.value = withTiming(0.2, { duration: duration.slow, easing: easing.in });
  }, [leaving, pin, tight, wide]);
  const wideStyle = useAnimatedStyle(() => ({ opacity: wide.value, transform: [{ scale: 0.6 + wide.value * 0.4 }] }));
  const tightStyle = useAnimatedStyle(() => ({ opacity: tight.value, transform: [{ scale: 0.6 + tight.value * 0.4 }] }));
  const pinStyle = useAnimatedStyle(() => ({ opacity: pin.value, transform: [{ scale: pin.value }] }));
  return (
    <View style={styles.art} accessibilityElementsHidden>
      <Animated.View style={[styles.ring, styles.ringWide, { backgroundColor: outer }, wideStyle]} />
      <Animated.View style={[styles.ring, styles.ringTight, { backgroundColor: inner }, tightStyle]} />
      <Animated.View style={[styles.pin, pinStyle]}>
        <MasjidPin />
      </Animated.View>
    </View>
  );
}

function WelcomeCopy({ skipped, children }: { skipped: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const still = reduced || skipped;
  const progress = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    progress.value = still ? 1 : withDelay(duration.base, withTiming(1, { duration: duration.fast, easing: easing.out }));
  }, [progress, still]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * tabBar.welcomeTravel }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24 },
  art: { alignSelf: 'center', width: 180, height: 180, marginBottom: 28, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderRadius: 999 },
  ringWide: { width: 156, height: 156 },
  ringTight: { width: 96, height: 96 },
  pin: { position: 'absolute' },
  title: { textAlign: 'center' },
  body: { textAlign: 'center', marginTop: 12 },
  list: { marginTop: 24, flexGrow: 0 },
  language: {
    minHeight: touchTarget,
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  spacer: { flex: 1 },
  primary: { minHeight: touchTarget, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.98 }] },
  secondary: { minHeight: touchTarget, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  notice: { marginBottom: 8 },
  search: { minHeight: touchTarget, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, justifyContent: 'center' },
  input: { fontFamily: fonts.jakarta, fontSize: 16, minHeight: touchTarget },
});
