import { useLocalSearchParams, Stack } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useFindOne } from '@/src/api/generated/masjids/masjids';
import type { MasjidDetailDto } from '@/src/api/generated/model';
import { save } from '@/src/api/generated/bookmarks/bookmarks';
import { useSession } from '@/src/auth/session';
import { ImamTools } from '@/src/masjid/ImamTools';
import { SuggestCorrection } from '@/src/masjid/SuggestCorrection';
import { deviceApproximate } from '@/src/masjid/approximate';
import { minutesUntilNext } from '@/src/masjid/countdown';
import { clockInZone, deviceTimeZone } from '@/src/modes/local-time';
import { TrustBadge } from '@/src/nearby/TrustBadge';
import { formatClock } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { colors, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

type TimeRow = { prayer: string; azanTime: string; jamaatTime: string | null; trustLevel: string };

export default function MasjidDetailScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id: string; lat?: string; lng?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const query = useFindOne(id);
  const session = useSession((state) => state.session);
  const prefs = usePrefsStore();
  const detail = readDetail(query.data);
  const lat = Number(Array.isArray(params.lat) ? params.lat[0] : params.lat);
  const lng = Number(Array.isArray(params.lng) ? params.lng[0] : params.lng);
  const rows = withDeviceFallback(readTimes(detail), detail, lat, lng, prefs);
  const deviceZone = deviceTimeZone();
  const traveling = Boolean(detail && detail.timezone !== deviceZone);
  const shown = detail && traveling ? rows.map((row) => shiftRow(row, detail.timezone, deviceZone)) : rows;
  const special = readSpecial(detail).map((row) =>
    detail && traveling ? { ...row, jamaatTime: row.jamaatTime ? clockInZone(row.jamaatTime, detail.timezone, deviceZone) : null } : row,
  );
  const remaining = detail ? minutesUntilNext(detail.timezone, rows) : null;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: String(detail?.names[0]?.name ?? t('tabs.nearby')) }} />
      {traveling ? <AppText style={styles.banner}>{t('modes.local')}</AppText> : null}
      {special.some((row) => row.scheduleKind === 'ramadan') ? <AppText style={styles.banner}>{t('modes.ramadan')}</AppText> : null}
      {special.some((row) => row.scheduleKind === 'eid') ? <AppText style={styles.banner}>{t('modes.eid')}</AppText> : null}
      {remaining !== null ? (
        <AppText numeric variant="title">
          {remaining} {t('detail.countdown')}
        </AppText>
      ) : null}
      {shown.map((row) => (
        <View key={row.prayer} style={styles.row}>
          <AppText>{row.prayer}</AppText>
          <AppText numeric>
            {formatClock(row.azanTime, prefs.clock)}
            {row.jamaatTime ? `  ${formatClock(row.jamaatTime, prefs.clock)}` : ''}
          </AppText>
          {row.trustLevel === 'approximate' ? (
            <AppText style={styles.approx}>{t('detail.approximate')}</AppText>
          ) : (
            <TrustBadge level={row.trustLevel} />
          )}
        </View>
      ))}
      {special.map((row) => (
        <View key={`${row.scheduleKind}-${row.prayer}-${row.slotIndex}`} style={styles.row}>
          <AppText>{row.prayer}</AppText>
          <AppText numeric>{row.jamaatTime ? formatClock(row.jamaatTime, prefs.clock) : ''}</AppText>
          <TrustBadge level="masjid_verified" />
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
      <FacilityChips facilities={detail?.facilities ?? {}} />
      {id ? <SuggestCorrection masjidId={id} lat={lat} lng={lng} signedIn={session !== null} /> : null}
      {id ? <ImamTools masjidId={id} signedIn={session !== null} /> : null}
      <Pressable
        accessibilityRole="button"
        disabled={!session || !id}
        onPress={() => {
          if (!id) return;
          void save({ masjidId: id, azanEnabled: false, reminderMinutes: [], includeWalk: false, soundId: 'default' });
        }}
        style={[styles.bookmark, !session && styles.bookmarkDisabled]}
      >
        <AppText>{t('detail.bookmark')}</AppText>
      </Pressable>
    </ScrollView>
  );
}

function FacilityChips({ facilities }: { facilities: Record<string, unknown> }) {
  const { t } = useTranslation();
  const shown = (['wudu', 'women', 'parking'] as const).filter((key) => facilities[key] === true);
  if (shown.length === 0) return null;
  return (
    <View style={styles.chips}>
      {shown.map((key) => (
        <View key={key} style={styles.chip}>
          <AppText>{t(`detail.${key}`)}</AppText>
        </View>
      ))}
    </View>
  );
}

function shiftRow(row: TimeRow, sourceZone: string, targetZone: string): TimeRow {
  return {
    ...row,
    azanTime: clockInZone(row.azanTime, sourceZone, targetZone),
    jamaatTime: row.jamaatTime ? clockInZone(row.jamaatTime, sourceZone, targetZone) : null,
  };
}

function readSpecial(detail: MasjidDetailDto | null): { prayer: string; jamaatTime: string | null; scheduleKind: string; slotIndex: number }[] {
  if (!detail?.specialTimes) return [];
  return detail.specialTimes.flatMap((row) => {
    const prayer = String(row.prayer ?? '');
    const scheduleKind = String(row.scheduleKind ?? '');
    if (!prayer || !scheduleKind) return [];
    return [{
      prayer,
      jamaatTime: row.jamaatTime ? String(row.jamaatTime) : null,
      scheduleKind,
      slotIndex: Number(row.slotIndex ?? 0),
    }];
  });
}

function readDetail(value: unknown): MasjidDetailDto | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as { timezone?: string; data?: MasjidDetailDto };
  if (record.timezone) return record as MasjidDetailDto;
  return record.data ?? null;
}

function withDeviceFallback(
  rows: TimeRow[],
  detail: MasjidDetailDto | null,
  lat: number,
  lng: number,
  prefs: { method: Parameters<typeof deviceApproximate>[0]['method']; asr: Parameters<typeof deviceApproximate>[0]['asr']; highLat: Parameters<typeof deviceApproximate>[0]['highLat']; adjustments: Parameters<typeof deviceApproximate>[0]['adjustments'] },
): TimeRow[] {
  if (!detail || !Number.isFinite(lat) || !Number.isFinite(lng)) return rows;
  const kept = rows.filter((row) => row.trustLevel !== 'approximate');
  const present = new Set(kept.map((row) => row.prayer));
  const calculated = deviceApproximate({
    lat,
    lng,
    iso2: detail.countryIso2,
    timeZone: detail.timezone,
    method: prefs.method,
    asr: prefs.asr,
    highLat: prefs.highLat,
    adjustments: prefs.adjustments,
  }).filter((row) => !present.has(row.prayer));
  return [...kept, ...calculated];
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
  banner: {
    minHeight: touchTarget,
    textAlignVertical: 'center',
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
  },
  buttonLabel: { color: colors.white },
  bookmark: {
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
  },
  bookmarkDisabled: { opacity: 0.45 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.verifiedBg,
  },
});
