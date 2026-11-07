import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BlurView } from 'expo-blur';
import { Search } from 'lucide-react-native';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNearby } from '@/src/api/generated/masjids/masjids';
import type { NearbyMasjidDto } from '@/src/api/generated/model';
import { readDeviceLocation } from '@/src/location/device-location';
import { searchPlaces, type GeocodeHit } from '@/src/location/nominatim';
import { usePlaceStore } from '@/src/location/place-store';
import { deviceTimeZone, minutesUntil } from '@/src/modes/local-time';
import { deviceId } from '@/src/nearby/device-id';
import { FilterChips } from '@/src/nearby/FilterChips';
import { MasjidSheet } from '@/src/nearby/MasjidSheet';
import { NearbyMap } from '@/src/nearby/NearbyMap';
import { RadiusChips } from '@/src/nearby/RadiusChips';
import { writeMeta } from '@/src/saved/cache';
import { track } from '@/src/shared/analytics';
import { duration } from '@/src/shared/theme/motion';
import { colors, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppIcon } from '@/src/shared/ui/AppIcon';
import { AppText } from '@/src/shared/ui/AppText';
import { Button } from '@/src/shared/ui/Button';
import { useSheetBottomInset } from '@/src/shared/ui/screenInsets';

const SHEET_PADDING = [140, 280, 480];
const SOON_MINUTES = 60;

export default function NearbyScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const sheetInset = useSheetBottomInset();
  const setPlace = usePlaceStore((state) => state.setPlace);
  const place = usePlaceStore((state) => state.place);
  const search = useRef<ComponentRef<typeof TextInput>>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<GeocodeHit[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [radiusM, setRadiusM] = useState(1000);
  const [radiusOpen, setRadiusOpen] = useState(false);
  const [soon, setSoon] = useState(false);
  const [verified, setVerified] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);
  const [sheetIndex, setSheetIndex] = useState(0);
  const ring = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    void track('nearby_view');
  }, []);
  const nearby = useNearby(
    { lat: place?.lat ?? 0, lng: place?.lng ?? 0, radiusM },
    {
      query: { enabled: place !== null },
      request: { headers: { 'x-device-id': deviceId } },
    },
  );
  const source = readMasjids(nearby.data);
  const masjids = filterMasjids(source, { query, soon, verified });
  const sheetStatus = nearby.isFetching && source.length === 0 ? 'loading' : nearby.isError && source.length > 0 ? 'offline' : nearby.isError ? 'error' : 'ready';
  const deviceZone = deviceTimeZone();
  const traveling = masjids.some((masjid) => masjid.nextJamaat && masjid.nextJamaat.timezone !== deviceZone);
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.value,
    transform: [{ scale: 0.8 + ring.value * 0.4 }],
  }));

  async function useLocation() {
    setNotice(null);
    const result = await readDeviceLocation();
    if (!result.ok) {
      void track('location_deny');
      setNotice(t('nearby.permissionDenied'));
      search.current?.focus();
      return;
    }
    void track('location_allow');
    await choosePlace({ lat: result.lat, lng: result.lng, label: t('nearby.yourLocation') });
  }

  async function onSearch() {
    void track('city_search');
    const next = await searchPlaces(query);
    setHits(next);
    setNotice(next.length === 0 && filterMasjids(readMasjids(nearby.data), { query, soon: false, verified: false }).length === 0 ? t('nearby.noResults') : null);
  }

  async function choosePlace(next: GeocodeHit) {
    setPlace(next);
    setHits([]);
    setQuery('');
    setSelectedId(null);
    await writeMeta('place', JSON.stringify(next));
  }

  function chooseRadius(next: number) {
    if (reduced) {
      setRadiusM(next);
      return;
    }
    ring.value = 0;
    ring.value = withSequence(withTiming(1, { duration: duration.fast }), withTiming(0, { duration: duration.fast }));
    setTimeout(() => setRadiusM(next), duration.fast);
  }

  function widen() {
    const steps = [500, 1000, 2000, 5000];
    chooseRadius(steps.find((step) => step > radiusM) ?? 5000);
  }

  return (
    <View style={[styles.screen, { backgroundColor: palette.sand }]}>
      {place ? (
        <View style={styles.map}>
          <NearbyMap
            center={place}
            masjids={masjids}
            selectedId={selectedId}
            paddingBottom={SHEET_PADDING[sheetIndex] ?? 140}
            recenterKey={recenterKey}
            onSelect={setSelectedId}
          />
          <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: palette.primary }, ringStyle]} />
          <MasjidSheet
            masjids={masjids}
            selectedId={selectedId}
            radiusM={radiusM}
            lat={place.lat}
            lng={place.lng}
            onSelect={setSelectedId}
            onSnap={setSheetIndex}
            onWiden={widen}
            onSearch={() => search.current?.focus()}
            status={sheetStatus}
            onRetry={() => void nearby.refetch()}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('nearby.recenter')}
            onPress={() => {
              setSelectedId(null);
              setRecenterKey((value) => value + 1);
            }}
            style={({ pressed }) => [
              styles.recenter,
              pressed && styles.pressed,
              { backgroundColor: palette.white, borderColor: palette.line, bottom: sheetInset + 132 },
            ]}
          >
            <AppIcon name="pin" color={palette.primary} />
          </Pressable>
        </View>
      ) : (
        <View style={[styles.fallback, { paddingTop: insets.top + 120 }]}>
          <AppText style={{ color: palette.muted }}>{t('nearby.why')}</AppText>
          <Button label={t('nearby.useLocation')} onPress={() => void useLocation()} />
        </View>
      )}
      <View style={[styles.overlay, { top: insets.top + 8 }]}>
        <View style={[styles.search, { borderColor: palette.line }]}>
          <BlurView intensity={48} tint={palette.sand === colors.sand ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: palette.white, opacity: 0.72 }]} />
          <Search color={palette.muted} size={20} />
          <TextInput
            ref={search}
            accessibilityLabel={t('nearby.searchMasjid')}
            placeholder={t('nearby.searchMasjid')}
            placeholderTextColor={palette.muted}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => void onSearch()}
            returnKeyType="search"
            style={[styles.input, { color: palette.ink }]}
          />
        </View>
        <View style={styles.chips}>
          <FilterChips
            radiusM={radiusM}
            soon={soon}
            verified={verified}
            onWithin={() => setRadiusOpen((open) => !open)}
            onSoon={() => setSoon((value) => !value)}
            onVerified={() => setVerified((value) => !value)}
          />
        </View>
        {radiusOpen ? <RadiusChips value={radiusM} onChange={chooseRadius} /> : null}
        {notice ? <AppText style={[styles.notice, { color: palette.ink, backgroundColor: palette.white }]}>{notice}</AppText> : null}
        {traveling ? <AppText style={[styles.notice, { backgroundColor: palette.alertBg, color: palette.alertText }]}>{t('modes.local')}</AppText> : null}
        {hits.map((hit) => (
          <Pressable
            key={`${hit.lat},${hit.lng}`}
            accessibilityRole="button"
            accessibilityLabel={hit.label}
            onPress={() => void choosePlace(hit)}
            style={[styles.hit, { backgroundColor: palette.white, borderColor: palette.line }]}
          >
            <AppText numberOfLines={2}>{hit.label}</AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function readMasjids(value: unknown): NearbyMasjidDto[] {
  if (!value || typeof value !== 'object') return [];
  const record = value as { masjids?: NearbyMasjidDto[]; data?: { masjids?: NearbyMasjidDto[] } };
  return record.masjids ?? record.data?.masjids ?? [];
}

function filterMasjids(masjids: NearbyMasjidDto[], filters: { query: string; soon: boolean; verified: boolean }): NearbyMasjidDto[] {
  const query = filters.query.trim().toLowerCase();
  const named = query.length >= 2 ? masjids.filter((masjid) => masjid.name.toLowerCase().includes(query)) : [];
  const base = named.length > 0 ? named : masjids;
  return base.filter((masjid) => {
    const trust = masjid.nextJamaat?.trustLevel;
    if (filters.verified && trust !== 'masjid_verified' && trust !== 'community_verified') return false;
    if (!filters.soon) return true;
    const jamaat = masjid.nextJamaat;
    if (!jamaat?.jamaatTime) return false;
    const minutes = minutesUntil(jamaat.jamaatTime, jamaat.timezone);
    return minutes !== null && minutes >= 0 && minutes <= SOON_MINUTES;
  });
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  map: { flex: 1 },
  overlay: { position: 'absolute', start: 16, end: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  fallback: { flex: 1, paddingHorizontal: 24, gap: 16 },
  button: { minHeight: touchTarget, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  pressed: { transform: [{ scale: 0.98 }] },
  search: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#12261F',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  input: { flex: 1, minHeight: touchTarget, fontFamily: fonts.jakarta, fontSize: 16 },
  ring: {
    position: 'absolute',
    top: '30%',
    alignSelf: 'center',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
  },
  recenter: {
    position: 'absolute',
    end: 16,
    width: touchTarget,
    height: touchTarget,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#12261F',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  notice: { marginTop: 8, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, overflow: 'hidden' },
  hit: { minHeight: touchTarget, justifyContent: 'center', marginTop: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
});
