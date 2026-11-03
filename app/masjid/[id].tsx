import { useEffect, useState } from 'react';
import { useLocalSearchParams, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useFindOne } from '@/src/api/generated/masjids/masjids';
import type { MasjidDetailDto } from '@/src/api/generated/model';
import { removeBookmark, save } from '@/src/api/generated/bookmarks/bookmarks';
import { useSession } from '@/src/auth/session';
import { ImamTools } from '@/src/masjid/ImamTools';
import { SuggestCorrection } from '@/src/masjid/SuggestCorrection';
import { deviceApproximate } from '@/src/masjid/approximate';
import { JamaatClock } from '@/src/masjid/JamaatClock';
import { clockInZone, deviceTimeZone } from '@/src/modes/local-time';
import { promptSignIn } from '@/src/auth/sign-in-sheet';
import { track } from '@/src/shared/analytics';
import { readBookmarks, readMeta, readPrayerCache, removeLocalBookmark, saveLocalBookmark, writeMeta, writePrayerCache } from '@/src/saved/cache';
import { useSavedCount } from '@/src/saved/count';
import { TrustBadge } from '@/src/nearby/TrustBadge';
import { formatClock, formatDistance } from '@/src/settings/format';
import { AppIcon } from '@/src/shared/ui/AppIcon';
import { usePrefsStore } from '@/src/settings/prefs';
import { haptic } from '@/src/shared/haptics';
import { duration, easing, spring, tabBar } from '@/src/shared/theme/motion';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { Skeleton } from '@/src/shared/ui/Skeleton';
import { useToast } from '@/src/shared/ui/toast';

type TimeRow = { prayer: string; azanTime: string; jamaatTime: string | null; trustLevel: string };

export default function MasjidDetailScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const params = useLocalSearchParams<{ id: string; lat?: string; lng?: string; name?: string; prayer?: string; jamaat?: string; trust?: string; distance?: string; walk?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const previewName = firstParam(params.name);
  const previewPrayer = firstParam(params.prayer);
  const previewJamaat = firstParam(params.jamaat);
  const previewTrust = firstParam(params.trust);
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
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const distanceM = Number(firstParam(params.distance));
  const walkMinutes = Number(firstParam(params.walk));
  const [upcoming, setUpcoming] = useState<string | null>(previewPrayer || null);
  const [cached, setCached] = useState<TimeRow[]>([]);
  const mark = useSharedValue(1);
  const bookmarkMotion = useAnimatedStyle(() => ({ transform: [{ scale: mark.value }] }));
  const reduced = useReducedMotion();
  const entered = useSharedValue(reduced ? 1 : 0);
  const highlight = useSharedValue(0);
  useEffect(() => {
    entered.value = withTiming(1, { duration: reduced ? 0 : duration.base, easing: easing.out });
  }, [entered, reduced]);
  const enterStyle = useAnimatedStyle(() => ({
    opacity: entered.value,
    transform: [{ translateY: (1 - entered.value) * tabBar.travel }],
  }));
  const setCount = useSavedCount((state) => state.setCount);
  useEffect(() => {
    if (!id || !detail || !query.dataUpdatedAt) return;
    const times = readTimes(detail);
    if (times.length === 0) return;
    const stamp = new Date(query.dataUpdatedAt).toISOString();
    void writePrayerCache(times.map((row) => ({
      masjidId: id,
      prayer: row.prayer,
      jamaatTime: row.jamaatTime,
      trustLevel: row.trustLevel,
      updatedAt: stamp,
    })));
  }, [detail, id, query.dataUpdatedAt]);
  useEffect(() => {
    void track('masjid_open');
  }, []);
  useEffect(() => {
    if (!id) return;
    void readBookmarks().then((rows) => setSaved(rows.some((row) => row.masjidId === id)));
    void readPrayerCache().then((cachedRows) => {
      const rowsForMasjid = cachedRows.filter((row) => row.masjidId === id);
      setCached(rowsForMasjid.map((row) => ({
        prayer: row.prayer,
        azanTime: row.jamaatTime ?? '',
        jamaatTime: row.jamaatTime,
        trustLevel: row.trustLevel,
      })));
      setCachedAt(rowsForMasjid.find((row) => row.updatedAt)?.updatedAt ?? null);
    });
  }, [id]);
  const visible = shown.length > 0 ? shown : cached.length > 0 ? cached : previewPrayer ? [{
    prayer: previewPrayer,
    azanTime: previewJamaat || '00:00',
    jamaatTime: previewJamaat || null,
    trustLevel: previewTrust || 'approximate',
  }] : [];

  async function bookmark() {
    if (!id) return;
    const name = String(detail?.names[0]?.name ?? previewName ?? id);
    mark.value = withSequence(withSpring(1.2, spring.default), withSpring(1, spring.default));
    haptic('light');
    if (saved) {
      const next = await removeLocalBookmark(id);
      setCount(next);
      setSaved(false);
      setNotice(t('common.removed'));
      if (session) {
        try {
          await removeBookmark(id);
        } catch {
          const restored = await saveLocalBookmark(
            { masjidId: id, azanEnabled: false, reminderMinutes: [], includeWalk: false, soundId: 'default' },
            name,
          );
          setCount(restored);
          setSaved(true);
          haptic('warning');
          useToast.getState().show(t('detail.saveFailed'));
        }
      }
      return;
    }
    const next = await saveLocalBookmark(
      { masjidId: id, azanEnabled: false, reminderMinutes: [], includeWalk: false, soundId: 'default' },
      name,
    );
    setCount(next);
    setSaved(true);
    setNotice(t('detail.saved'));
    void track('save');
    if (!session) {
      const prompted = await readMeta('signin_prompted');
      if (!prompted) {
        await writeMeta('signin_prompted', '1');
        promptSignIn();
      }
      return;
    }
    try {
      await save({ masjidId: id, azanEnabled: false, reminderMinutes: [], includeWalk: false, soundId: 'default' });
    } catch {
      const rolled = await removeLocalBookmark(id);
      setCount(rolled);
      setSaved(false);
      haptic('warning');
      useToast.getState().show(t('detail.saveFailed'));
    }
  }

  const highlightIndex = Math.max(0, visible.findIndex((row) => row.prayer === (upcoming || previewPrayer)));
  useEffect(() => {
    const next = upcoming || previewPrayer ? (highlightIndex + 1) * touchTarget : 0;
    highlight.value = reduced ? next : withTiming(next, { duration: duration.base, easing: easing.out });
  }, [highlight, highlightIndex, previewPrayer, reduced, upcoming]);
  const highlightStyle = useAnimatedStyle(() => ({
    opacity: upcoming || previewPrayer ? 1 : 0,
    transform: [{ translateY: highlight.value }],
  }));

  return (
    <Animated.ScrollView style={[styles.screen, enterStyle, { backgroundColor: palette.sand }]} contentContainerStyle={styles.content}>
      <StatusBar style="light" />
      <Stack.Screen
        options={{
          title: String(detail?.names[0]?.name ?? previewName ?? t('tabs.nearby')),
          headerStyle: { backgroundColor: palette.primary },
          headerTintColor: palette.onPrimary,
          headerTitleStyle: { color: palette.onPrimary },
          headerRight: () => (
            <Animated.View style={bookmarkMotion}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('detail.bookmark')}
                accessibilityState={{ selected: saved }}
                onPress={() => void bookmark()}
                style={styles.headerSave}
              >
                <SaveIcon saved={saved} color={palette.onPrimary} />
              </Pressable>
            </Animated.View>
          ),
        }}
      />
      <View style={styles.meta}>
        <TrustBadge level={visible.find((row) => row.prayer === (upcoming || previewPrayer))?.trustLevel || previewTrust || 'approximate'} />
        {Number.isFinite(distanceM) ? <AppText numeric style={{ color: palette.muted }}>{formatDistance(distanceM, prefs.unit)}</AppText> : null}
        {Number.isFinite(walkMinutes) ? <AppText numeric style={{ color: palette.muted }}>{t('card.walk', { count: walkMinutes })}</AppText> : null}
      </View>
      {query.isPending && visible.length === 0 ? <Skeleton variant="cards" /> : null}
      {query.isError ? (
        <View style={styles.block}>
          <AppText>{t('common.error')}</AppText>
          {cachedAt ? <AppText style={{ color: palette.muted }}>{t('common.lastUpdated')}</AppText> : null}
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.retry')} onPress={() => void query.refetch()} style={[styles.button, { backgroundColor: palette.primary }]}>
            <AppText style={{ color: palette.onPrimary }}>{t('common.retry')}</AppText>
          </Pressable>
        </View>
      ) : null}
      {traveling ? <ModeBanner label={t('modes.local')} /> : null}
      {special.some((row) => row.scheduleKind === 'ramadan') ? <ModeBanner label={t('modes.ramadan')} /> : null}
      {special.some((row) => row.scheduleKind === 'eid') ? <ModeBanner label={t('modes.eid')} /> : null}
      <JamaatClock
        timezone={detail?.timezone ?? deviceZone}
        times={visible}
        onUpcoming={(name) => setUpcoming((current) => (current === name ? current : name))}
      />
      <View style={[styles.table, { backgroundColor: palette.white, borderColor: palette.line }]}>
        <Animated.View pointerEvents="none" style={[styles.highlight, { backgroundColor: palette.verifiedBg }, highlightStyle]} />
        <View style={styles.row}>
          <AppText style={styles.prayer}>{t('detail.prayer')}</AppText>
          <AppText numeric style={styles.time}>{t('detail.azan')}</AppText>
          <AppText numeric style={styles.time}>{t('detail.jamaatCol')}</AppText>
        </View>
        {visible.map((row) => (
          <View key={row.prayer} style={styles.row}>
            <AppText style={styles.prayer}>{t(`prayers.${row.prayer}`, { defaultValue: row.prayer })}</AppText>
            <AppText numeric style={styles.time}>{formatClock(row.azanTime, prefs.clock)}</AppText>
            <AppText numeric style={styles.time}>{row.jamaatTime ? formatClock(row.jamaatTime, prefs.clock) : '—'}</AppText>
          </View>
        ))}
      </View>
      {special.map((row) => (
        <View key={`${row.scheduleKind}-${row.prayer}-${row.slotIndex}`} style={styles.row}>
          <AppText style={styles.prayer}>{t(`prayers.${row.prayer}`, { defaultValue: row.prayer })}</AppText>
          <AppText numeric>{row.jamaatTime ? formatClock(row.jamaatTime, prefs.clock) : ''}</AppText>
          <TrustBadge level="masjid_verified" />
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('detail.directions')}
        disabled={!Number.isFinite(lat) || !Number.isFinite(lng)}
        onPress={() => void Linking.openURL(`https://www.openstreetmap.org/directions?to=${lat}%2C${lng}`)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed, { backgroundColor: palette.primary }]}
      >
        <AppText style={{ color: palette.onPrimary }}>{t('detail.directions')}</AppText>
      </Pressable>
      <FacilityChips facilities={detail?.facilities ?? {}} />
      {id ? <SuggestCorrection masjidId={id} lat={lat} lng={lng} signedIn={session !== null} /> : null}
      {id ? <ImamTools masjidId={id} signedIn={session !== null} /> : null}
      {notice ? <AppText accessibilityLiveRegion="polite">{notice}</AppText> : null}
    </Animated.ScrollView>
  );
}

function SaveIcon({ saved, color }: { saved: boolean; color: string }) {
  const reduced = useReducedMotion();
  const filled = useSharedValue(saved ? 1 : 0);
  useEffect(() => {
    filled.value = withTiming(saved ? 1 : 0, { duration: reduced ? 0 : duration.fast });
  }, [filled, reduced, saved]);
  const outline = useAnimatedStyle(() => ({ opacity: 1 - filled.value }));
  const solid = useAnimatedStyle(() => ({ opacity: filled.value }));
  return (
    <View>
      <Animated.View style={outline}>
        <AppIcon name="bookmark" color={color} filled={false} />
      </Animated.View>
      <Animated.View style={[styles.filledIcon, solid]}>
        <AppIcon name="bookmark" color={color} filled />
      </Animated.View>
    </View>
  );
}

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

function ModeBanner({ label }: { label: string }) {
  const palette = useColors();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(reduced ? 1 : 0);
  const translateY = useSharedValue(reduced ? 0 : -12);
  useEffect(() => {
    opacity.value = withTiming(1, { duration: reduced ? 0 : duration.base, easing: easing.out });
    translateY.value = withTiming(0, { duration: reduced ? 0 : duration.base, easing: easing.out });
  }, [label, opacity, reduced, translateY]);
  const motion = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));
  return (
    <Animated.View style={motion}>
      <AppText style={[styles.banner, { backgroundColor: palette.alertBg, color: palette.alertText }]}>{label}</AppText>
    </Animated.View>
  );
}

function FacilityChips({ facilities }: { facilities: Record<string, unknown> }) {
  const { t } = useTranslation();
  const palette = useColors();
  const shown = (['wudu', 'women', 'parking'] as const).filter((key) => facilities[key] === true);
  if (shown.length === 0) return null;
  return (
    <View style={styles.chips}>
      {shown.map((key) => (
        <View key={key} style={[styles.chip, { backgroundColor: palette.verifiedBg }]}>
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
  screen: { flex: 1 },
  content: { padding: 20, gap: 12 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  headerSave: { minWidth: touchTarget, minHeight: touchTarget, alignItems: 'center', justifyContent: 'center' },
  filledIcon: { position: 'absolute' },
  table: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  highlight: { position: 'absolute', start: 0, end: 0, height: touchTarget },
  row: { minHeight: touchTarget, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  prayer: { flex: 1 },
  time: { width: 88 },
  block: { gap: 8 },
  pressed: { transform: [{ scale: 0.98 }] },
  banner: {
    minHeight: touchTarget,
    textAlignVertical: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  button: {
    minHeight: touchTarget,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
  },
});
