import { useLocalSearchParams, Stack } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useFindOne } from '@/src/api/generated/masjids/masjids';
import type { MasjidDetailDto } from '@/src/api/generated/model';
import { deviceApproximate } from '@/src/masjid/approximate';
import { minutesUntilNext } from '@/src/masjid/countdown';
import { TrustBadge } from '@/src/nearby/TrustBadge';
import { colors, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

type TimeRow = { prayer: string; azanTime: string; jamaatTime: string | null; trustLevel: string };

export default function MasjidDetailScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id: string; lat?: string; lng?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const query = useFindOne(id);
  const detail = readDetail(query.data);
  const lat = Number(Array.isArray(params.lat) ? params.lat[0] : params.lat);
  const lng = Number(Array.isArray(params.lng) ? params.lng[0] : params.lng);
  const rows = withDeviceFallback(readTimes(detail), detail, lat, lng);
  const remaining = detail ? minutesUntilNext(detail.timezone, rows) : null;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: String(detail?.names[0]?.name ?? t('tabs.nearby')) }} />
      {remaining !== null ? (
        <AppText numeric variant="title">
          {remaining} {t('detail.countdown')}
        </AppText>
      ) : null}
      {rows.map((row) => (
        <View key={row.prayer} style={styles.row}>
          <AppText>{row.prayer}</AppText>
          <AppText numeric>
            {row.azanTime}
            {row.jamaatTime ? `  ${row.jamaatTime}` : ''}
          </AppText>
          {row.trustLevel === 'approximate' ? (
            <AppText style={styles.approx}>{t('detail.approximate')}</AppText>
          ) : (
            <TrustBadge level={row.trustLevel} />
          )}
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        disabled={!Number.isFinite(lat) || !Number.isFinite(lng)}
        onPress={() => void Linking.openURL(`geo:${lat},${lng}`)}
        style={styles.button}
      >
        <AppText style={styles.buttonLabel}>{t('detail.directions')}</AppText>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: true }} style={styles.bookmark}>
        <AppText>{t('detail.bookmark')}</AppText>
      </Pressable>
    </ScrollView>
  );
}

function readDetail(value: unknown): MasjidDetailDto | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as { timezone?: string; data?: MasjidDetailDto };
  if (record.timezone) return record as MasjidDetailDto;
  return record.data ?? null;
}

function withDeviceFallback(rows: TimeRow[], detail: MasjidDetailDto | null, lat: number, lng: number): TimeRow[] {
  if (!detail || !Number.isFinite(lat) || !Number.isFinite(lng)) return rows;
  const present = new Set(rows.map((row) => row.prayer));
  const missing = deviceApproximate({
    lat,
    lng,
    iso2: detail.countryIso2,
    timeZone: detail.timezone,
  }).filter((row) => !present.has(row.prayer));
  return [...rows, ...missing];
}

function readTimes(detail: MasjidDetailDto | null): TimeRow[] {
  if (!detail) return [];
  return detail.times.flatMap((row) => {
    const prayer = String(row.prayer ?? '');
    const azanTime = String(row.azanTime ?? '');
    if (!prayer || !azanTime) return [];
    return [{
      prayer,
      azanTime,
      jamaatTime: row.jamaatTime ? String(row.jamaatTime) : null,
      trustLevel: String(row.trustLevel ?? 'approximate'),
    }];
  });
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand },
  content: { padding: 20, gap: 12 },
  row: { minHeight: touchTarget, justifyContent: 'center', gap: 4 },
  approx: { color: colors.alertText },
  button: {
    minHeight: touchTarget,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { color: colors.white },
  bookmark: {
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.45,
  },
});
