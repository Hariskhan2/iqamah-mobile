import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useNearby } from '@/src/api/generated/masjids/masjids';
import type { NearbyMasjidDto } from '@/src/api/generated/model';
import { readDeviceLocation } from '@/src/location/device-location';
import { searchPlaces, type GeocodeHit } from '@/src/location/nominatim';
import { usePlaceStore } from '@/src/location/place-store';
import { deviceId } from '@/src/nearby/device-id';
import { MasjidPin } from '@/src/shared/ui/MasjidPin';
import { MasjidSheet } from '@/src/nearby/MasjidSheet';
import { NearbyMap } from '@/src/nearby/NearbyMap';
import { RadiusChips } from '@/src/nearby/RadiusChips';
import { deviceTimeZone } from '@/src/modes/local-time';
import { duration } from '@/src/shared/theme/motion';
import { fonts, touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppIcon } from '@/src/shared/ui/AppIcon';
import { AppText } from '@/src/shared/ui/AppText';
import { Reveal } from '@/src/shared/ui/Reveal';
import { Skeleton } from '@/src/shared/ui/Skeleton';
import { useTabScreenInsets } from '@/src/shared/ui/screenInsets';

const SHEET_PADDING = [140, 280, 480];

export default function NearbyScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useTabScreenInsets();
  const setPlace = usePlaceStore((state) => state.setPlace);
  const place = usePlaceStore((state) => state.place);
  const search = useRef<ComponentRef<typeof TextInput>>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<GeocodeHit[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [radiusM, setRadiusM] = useState(1000);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const ring = useSharedValue(0);
  const nearby = useNearby(
    { lat: place?.lat ?? 0, lng: place?.lng ?? 0, radiusM },
    {
      query: { enabled: place !== null },
      request: { headers: { 'x-device-id': deviceId } },
    },
  );
  const masjids = readMasjids(nearby.data);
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
      setNotice(t('nearby.permissionDenied'));
      return;
    }
    setPlace({ lat: result.lat, lng: result.lng, label: t('nearby.useLocation') });
  }

  async function onSearch() {
    const next = await searchPlaces(query);
    setHits(next);
    setNotice(next.length === 0 ? t('nearby.noResults') : null);
  }

  function chooseRadius(next: number) {
    ring.value = 0;
    ring.value = withSequence(
      withTiming(1, { duration: duration.fast }),
      withTiming(0, { duration: duration.fast }),
    );
    setTimeout(() => setRadiusM(next), duration.fast);
  }

  function widen() {
    const steps = [500, 1000, 2000, 5000];
    const next = steps.find((step) => step > radiusM) ?? 5000;
    chooseRadius(next);
  }

  return (
    <View style={[styles.screen, insets, { backgroundColor: palette.sand }]}>
      <Reveal>
        <AppText variant="title" style={styles.title} accessibilityRole="header">
          {t('tabs.nearby')}
        </AppText>
      </Reveal>
      {place ? null : (
        <Reveal delay={40}>
          <View style={[styles.hero, { backgroundColor: palette.white, borderColor: palette.line }]}>
            <MasjidPin />
            <AppText style={[styles.heroCopy, { color: palette.muted }]}>{t('nearby.why')}</AppText>
          </View>
        </Reveal>
      )}
      <Reveal delay={80}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('nearby.useLocation')}
          onPress={() => void useLocation()}
          style={({ pressed }) => [styles.button, { backgroundColor: palette.primary }, pressed && styles.pressed]}
        >
          <AppText style={{ color: palette.onPrimary }}>{t('nearby.continue')}</AppText>
        </Pressable>
      </Reveal>
      <Reveal delay={120}>
        <View style={[styles.search, { backgroundColor: palette.white, borderColor: palette.line }]}>
          <AppIcon name="search" color={palette.muted} size={20} />
          <TextInput
            ref={search}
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
      </Reveal>
      {notice ? <AppText style={{ color: palette.muted }}>{notice}</AppText> : null}
      {traveling ? <AppText style={[styles.banner, { backgroundColor: palette.alertBg, color: palette.alertText }]}>{t('modes.local')}</AppText> : null}
      {nearby.isError ? (
        <View>
          <AppText>
            {t('common.error')}
            {nearby.dataUpdatedAt ? ` ${t('common.lastUpdated')}` : ''}
          </AppText>
          {masjids.length === 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.retry')} onPress={() => void nearby.refetch()} style={[styles.button, { backgroundColor: palette.primary }]}>
              <AppText style={{ color: palette.onPrimary }}>{t('common.retry')}</AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {place && nearby.isFetching && masjids.length === 0 ? <Skeleton variant="cards" /> : null}
      {place ? <AppText numeric style={{ color: palette.muted }}>{place.label}</AppText> : null}
      <RadiusChips value={radiusM} onChange={chooseRadius} />
      {place ? (
        <View style={styles.map}>
          <NearbyMap
            center={place}
            masjids={masjids}
            selectedId={selectedId}
            paddingBottom={SHEET_PADDING[sheetIndex] ?? 140}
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
          />
        </View>
      ) : null}
      {hits.map((hit) => (
        <Pressable
          key={`${hit.lat},${hit.lng}`}
          accessibilityRole="button"
          accessibilityLabel={hit.label}
          onPress={() => {
            setPlace(hit);
            setHits([]);
          }}
          style={[styles.hit, { backgroundColor: palette.white, borderColor: palette.line }]}
        >
          <AppText>{hit.label}</AppText>
        </Pressable>
      ))}
    </View>
  );
}

function readMasjids(value: unknown): NearbyMasjidDto[] {
  if (!value || typeof value !== 'object') return [];
  const record = value as { masjids?: NearbyMasjidDto[]; data?: { masjids?: NearbyMasjidDto[] } };
  return record.masjids ?? record.data?.masjids ?? [];
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20 },
  title: { marginBottom: 16 },
  hero: {
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 22,
    marginBottom: 14,
  },
  heroCopy: { textAlign: 'center', fontSize: 15, lineHeight: 22 },
  banner: {
    minHeight: touchTarget,
    marginTop: 12,
    borderRadius: 12,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  button: {
    minHeight: touchTarget,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  search: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#12261F',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  input: {
    flex: 1,
    minHeight: touchTarget,
    fontFamily: fonts.jakarta,
    fontSize: 16,
  },
  map: { flex: 1, marginTop: 12, borderRadius: 16, overflow: 'hidden' },
  ring: {
    position: 'absolute',
    top: '30%',
    alignSelf: 'center',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
  },
  hit: {
    minHeight: touchTarget,
    justifyContent: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
});
