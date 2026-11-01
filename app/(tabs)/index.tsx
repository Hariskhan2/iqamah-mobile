import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { readDeviceLocation } from '@/src/location/device-location';
import { searchPlaces, type GeocodeHit } from '@/src/location/nominatim';
import { usePlaceStore } from '@/src/location/place-store';
import { colors, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

export default function NearbyScreen() {
  const { t } = useTranslation();
  const setPlace = usePlaceStore((state) => state.setPlace);
  const place = usePlaceStore((state) => state.place);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<GeocodeHit[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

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
      {place ? (
        <AppText numeric style={styles.body}>
          {place.label}
        </AppText>
      ) : (
        <AppText style={styles.body}>{t('nearby.placeholder')}</AppText>
      )}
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand, padding: 20, paddingTop: 64 },
  title: { color: colors.ink, marginBottom: 12 },
  body: { color: colors.muted, marginTop: 12 },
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
  hit: {
    minHeight: touchTarget,
    justifyContent: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.white,
    borderRadius: 12,
  },
});
