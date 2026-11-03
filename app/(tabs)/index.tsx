import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNearby } from '@/src/api/generated/masjids/masjids';
import type { NearbyMasjidDto } from '@/src/api/generated/model';
import { readDeviceLocation } from '@/src/location/device-location';
import { searchPlaces, type GeocodeHit } from '@/src/location/nominatim';
import { usePlaceStore } from '@/src/location/place-store';
import { AddMasjid } from '@/src/nearby/AddMasjid';
import { deviceId } from '@/src/nearby/device-id';
import { MasjidSheet } from '@/src/nearby/MasjidSheet';
import { NearbyMap } from '@/src/nearby/NearbyMap';
import { RadiusChips } from '@/src/nearby/RadiusChips';
import { deviceTimeZone } from '@/src/modes/local-time';
import { colors, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';
import { Skeleton } from '@/src/shared/ui/Skeleton';

export default function NearbyScreen() {
  const { t } = useTranslation();
  const setPlace = usePlaceStore((state) => state.setPlace);
  const place = usePlaceStore((state) => state.place);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<GeocodeHit[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [radiusM, setRadiusM] = useState(1000);
  const [selectedId, setSelectedId] = useState<string | null>(null);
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

  return (
    <View style={styles.screen}>
      <AppText variant="title" style={styles.title} accessibilityRole="header">
        {t('tabs.nearby')}
      </AppText>
      <Pressable
        accessibilityRole="button"
        onPress={() => void useLocation()}
        style={styles.button}
      >
        <AppText style={styles.buttonLabel}>{t('nearby.useLocation')}</AppText>
      </Pressable>
      <TextInput
        accessibilityLabel={t('nearby.searchPlaceholder')}
        placeholder={t('nearby.searchPlaceholder')}
        placeholderTextColor={colors.muted}
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={() => void onSearch()}
        returnKeyType="search"
        style={styles.input}
      />
      {notice ? <AppText style={styles.body}>{notice}</AppText> : null}
      {traveling ? <AppText style={styles.banner}>{t('modes.local')}</AppText> : null}
      {nearby.isError ? (
        <View>
          <AppText>{t('common.error')}</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.retry')} onPress={() => void nearby.refetch()} style={styles.button}>
            <AppText style={styles.buttonLabel}>{t('common.retry')}</AppText>
          </Pressable>
        </View>
      ) : null}
      {place && nearby.isFetching && masjids.length === 0 ? <Skeleton /> : null}
      {place ? (
        <AppText numeric style={styles.body}>
          {place.label}
        </AppText>
      ) : (
        <AppText style={styles.body}>{t('nearby.placeholder')}</AppText>
      )}
      <RadiusChips value={radiusM} onChange={setRadiusM} />
      {place ? (
        <View style={styles.map}>
          <NearbyMap
            center={place}
            masjids={masjids}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          {masjids.length === 0 ? <AddMasjid lat={place.lat} lng={place.lng} /> : null}
          <MasjidSheet masjids={masjids} selectedId={selectedId} onSelect={setSelectedId} />
        </View>
      ) : null}
      {hits.map((hit) => (
        <Pressable
          key={`${hit.lat},${hit.lng}`}
          accessibilityRole="button"
          onPress={() => {
            setPlace(hit);
            setHits([]);
          }}
          style={styles.hit}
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
  screen: { flex: 1, backgroundColor: colors.sand, padding: 20, paddingTop: 64 },
  title: { color: colors.ink, marginBottom: 12 },
  body: { color: colors.muted, marginTop: 12 },
  banner: {
    minHeight: touchTarget,
    marginTop: 12,
    backgroundColor: colors.alertBg,
    color: colors.alertText,
    borderRadius: 12,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  button: {
    minHeight: touchTarget,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonLabel: { color: colors.white },
  input: {
    minHeight: touchTarget,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    color: colors.ink,
    fontFamily: fonts.jakarta,
    fontSize: 16,
  },
  map: { flex: 1, marginTop: 12, borderRadius: 16, overflow: 'hidden' },
  hit: {
    minHeight: touchTarget,
    justifyContent: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.white,
    borderRadius: 12,
  },
});
