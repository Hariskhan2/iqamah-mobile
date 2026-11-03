import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { readDeviceLocation } from '@/src/location/device-location';
import { searchPlaces, type GeocodeHit } from '@/src/location/nominatim';
import { usePlaceStore, type Place } from '@/src/location/place-store';
import { writeMeta } from '@/src/saved/cache';
import { track } from '@/src/shared/analytics';
import { useOnboarding } from '@/src/shared/onboarding';
import { AppLocale, locales } from '@/src/shared/i18n';
import { languageNames } from '@/src/shared/i18n/languages';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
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

  useEffect(() => {
    void track('welcome_view');
  }, []);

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
    await enter({ lat: result.lat, lng: result.lng, label: t('nearby.yourLocation') });
  }

  async function onSearch() {
    void track('city_search');
    const next = await searchPlaces(query);
    setHits(next);
    setNotice(next.length === 0 ? t('nearby.noResults') : null);
  }

  return (
    <View style={[styles.screen, { backgroundColor: palette.sand, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.art} accessibilityElementsHidden>
        <Svg width={180} height={180}>
          <Circle cx={90} cy={90} r={78} fill={palette.verifiedBg} />
          <Circle cx={90} cy={90} r={48} fill={palette.white} />
        </Svg>
        <View style={styles.pin}>
          <MasjidPin />
        </View>
      </View>
      <AppText variant="title" style={styles.title}>
        {t('welcome.title')}
      </AppText>
      <AppText style={[styles.body, { color: palette.muted }]}>
        {t('welcome.body')}
      </AppText>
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
        <View>
          <View style={[styles.search, { backgroundColor: palette.white, borderColor: palette.line }]}>
            <TextInput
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
        </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24 },
  art: { alignSelf: 'center', width: 180, height: 180, marginBottom: 28, alignItems: 'center', justifyContent: 'center' },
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
