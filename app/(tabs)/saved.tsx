import { useEffect, useRef, useState, type ReactNode } from 'react';
import { I18nManager, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { removeBookmark, save, sync } from '@/src/api/generated/bookmarks/bookmarks';
import type { BookmarkDto } from '@/src/api/generated/model';
import { promptSignIn } from '@/src/auth/sign-in-sheet';
import { useSession } from '@/src/auth/session';
import { haptic } from '@/src/shared/haptics';
import { duration, easing } from '@/src/shared/theme/motion';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { deviceTimeZone, minutesUntil } from '@/src/modes/local-time';
import { formatClock } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { isStale, readBookmarks, readMasjidNames, readPrayerCache, readSyncedAt, removeLocalBookmark, saveLocalBookmark, writeBookmarks, writePrayerCache } from '@/src/saved/cache';
import { useSavedCount } from '@/src/saved/count';
import { askNotificationPermission, exactAlarmGranted, notificationPermission, openExactAlarmSettings, rescheduleSavedAlerts } from '@/src/notifications/schedule';
import { track } from '@/src/shared/analytics';
import { AzanCard } from '@/src/saved/AzanCard';
import { useTabScreenInsets } from '@/src/shared/ui/screenInsets';
import { onTabReselect } from '@/src/shared/ui/tabReselect';
import { useToast } from '@/src/shared/ui/toast';
import { useTabBarScroll } from '@/src/shared/ui/tabBarVisibility';

export default function SavedScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useTabScreenInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const onOffset = useTabBarScroll();
  useEffect(() => onTabReselect('saved', () => scroll.current?.scrollTo({ y: 0, animated: true })), []);
  const session = useSession((state) => state.session);
  const clear = useSession((state) => state.clear);
  const setCount = useSavedCount((state) => state.setCount);
  const clock = usePrefsStore((state) => state.clock);
  const [rows, setRows] = useState<BookmarkDto[]>([]);
  const [times, setTimes] = useState<Awaited<ReturnType<typeof readPrayerCache>>>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [stale, setStale] = useState(false);
  const [changed, setChanged] = useState(false);
  const [removed, setRemoved] = useState<BookmarkDto | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [askNotify, setAskNotify] = useState(false);
  const [pendingAzan, setPendingAzan] = useState<BookmarkDto | null>(null);
  const [exactOff, setExactOff] = useState(false);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void readBookmarks().then((cached) => {
      setRows(cached);
      setCount(cached.length);
    });
    void readMasjidNames().then(setNames);
    void readPrayerCache().then(setTimes);
    void exactAlarmGranted().then((granted) => setExactOff(!granted));
    void readSyncedAt().then((value) => {
      setSyncedAt(value);
      setStale(isStale(value));
    });
  }, [session?.accessToken, setCount]);

  useEffect(() => {
    if (!session) return;
    void sync()
      .then(async (result) => {
        const body = readSync(result);
        const local = await readBookmarks();
        const serverIds = new Set(body.bookmarks.map((row) => row.masjidId));
        const kept = local.filter((row) => !serverIds.has(row.masjidId));
        const merged = [...body.bookmarks, ...kept];
        setRows(merged);
        setCount(merged.length);
        setStale(false);
        setFailure(kept.length > 0 ? t('detail.saveFailed') : null);
        setChanged(body.times.some((row) => row.updatedAt !== null && Date.now() - Date.parse(row.updatedAt) < 24 * 60 * 60 * 1000));
        const stamp = new Date().toISOString();
        setSyncedAt(stamp);
        await writeBookmarks(merged, stamp);
        await writePrayerCache(body.times);
        await rescheduleSavedAlerts();
      })
      .catch(async () => {
        const stamp = await readSyncedAt();
        setSyncedAt(stamp);
        setStale(true);
        setFailure(t('common.error'));
        const cached = await readBookmarks();
        setRows(cached);
        setCount(cached.length);
      });
  }, [session, setCount, t]);

  async function changeBookmark(next: BookmarkDto) {
    const previous = rows.find((row) => row.masjidId === next.masjidId);
    if (next.azanEnabled && !previous?.azanEnabled) {
      const permission = await notificationPermission();
      if (permission !== 'granted') {
        setPendingAzan(next);
        setAskNotify(true);
        return;
      }
    }
    await update(next);
    if (next.azanEnabled && !previous?.azanEnabled) void track('azan_on');
  }

  async function allowNotifications() {
    const granted = await askNotificationPermission();
    setAskNotify(false);
    const next = pendingAzan;
    setPendingAzan(null);
    if (granted) void track('notify_allow');
    if (granted && next) {
      await update(next);
      void track('azan_on');
    }
  }

  async function fixExactAlarm() {
    await openExactAlarmSettings();
    setExactOff(!(await exactAlarmGranted()));
  }

  async function update(next: BookmarkDto) {
    if (!session) {
      const previous = rows;
      setRows(rows.map((row) => (row.masjidId === next.masjidId ? next : row)));
      try {
        await saveLocalBookmark(next, names[next.masjidId] ?? next.masjidId);
        await rescheduleSavedAlerts();
        if (next.azanEnabled || next.reminderMinutes.length > 0) promptSignIn();
      } catch {
        setRows(previous);
        haptic('warning');
        setFailure(t('detail.saveFailed'));
      }
      return;
    }
    const previous = rows;
    const updated = rows.map((row) => (row.masjidId === next.masjidId ? next : row));
    setRows(updated);
    setFailure(null);
    try {
      const saved = readBookmark(await save(next)) ?? next;
      const merged = updated.map((row) => (row.masjidId === saved.masjidId ? saved : row));
      setRows(merged);
      await writeBookmarks(merged);
      await rescheduleSavedAlerts();
    } catch {
      setRows(previous);
      haptic('warning');
      setFailure(t('detail.saveFailed'));
      useToast.getState().show(t('detail.saveFailed'));
    }
  }

  function queueRemove(row: BookmarkDto) {
    setRows((current) => current.filter((item) => item.masjidId !== row.masjidId));
    setRemoved(row);
    setCount(Math.max(0, useSavedCount.getState().count - 1));
    useToast.getState().show(t('common.removed'), {
      actionLabel: t('common.undo'),
      duration: 5000,
      onAction: () => undoRow(row),
    });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => {
      void removeLocalBookmark(row.masjidId);
      if (useSession.getState().session) void removeBookmark(row.masjidId);
      setRemoved(null);
    }, 5000);
  }

  function undoRow(row: BookmarkDto) {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setRows((current) => (current.some((item) => item.masjidId === row.masjidId) ? current : [...current, row]));
    setCount(useSavedCount.getState().count + 1);
    setRemoved(null);
  }

  return (
    <ScrollView ref={scroll} onScroll={(event) => onOffset(event.nativeEvent.contentOffset.y)} scrollEventThrottle={16} style={[styles.screen, { backgroundColor: palette.sand }]} contentContainerStyle={[styles.content, insets]}>
      <AppText variant="title" accessibilityRole="header">{t('tabs.saved')}</AppText>
      {!session ? <AppText style={{ color: palette.muted }}>{t('saved.localOnly')}</AppText> : null}
      {stale ? <AppText style={[styles.banner, { color: palette.alertText, backgroundColor: palette.alertBg }]}>{failure ?? t('saved.stale')} {syncedAt ? t('common.lastUpdated') : ''}</AppText> : null}
      {failure && !stale ? <AppText style={{ color: palette.alertText }}>{failure}</AppText> : null}
      {changed ? <ChangedBanner label={t('saved.changed')} dismissLabel={t('common.dismiss')} onDismiss={() => setChanged(false)} /> : null}
      {askNotify ? (
        <View style={[styles.bannerRow, { backgroundColor: palette.white, borderColor: palette.line, borderWidth: 1 }]}>
          <View style={{ flex: 1, gap: 8 }}>
            <AppText>{t('notify.why')}</AppText>
            <Pressable accessibilityRole="button" onPress={() => void allowNotifications()} style={[styles.button, { backgroundColor: palette.primary }]}>
              <AppText style={{ color: palette.onPrimary }}>{t('notify.allow')}</AppText>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => { setAskNotify(false); setPendingAzan(null); }} style={styles.button}>
              <AppText>{t('auth.notNow')}</AppText>
            </Pressable>
          </View>
        </View>
      ) : null}
      {exactOff ? (
        <View style={[styles.bannerRow, { backgroundColor: palette.alertBg }]}>
          <AppText style={{ color: palette.alertText, flex: 1 }}>{t('notify.exact')}</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel={t('notify.fix')} onPress={() => void fixExactAlarm()} style={styles.dismiss}>
            <AppText>{t('notify.fix')}</AppText>
          </Pressable>
        </View>
      ) : null}
      <View style={styles.list}>
        {rows.length === 0 ? (
          <View style={styles.list}>
            <AppText style={{ color: palette.muted }}>{t('saved.placeholder')}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={t('saved.emptyAction')} onPress={() => router.push('/')} style={[styles.button, { backgroundColor: palette.primary }]}>
              <AppText style={{ color: palette.onPrimary }}>{t('saved.emptyAction')}</AppText>
            </Pressable>
          </View>
        ) : null}
        {rows.map((row) => (
          <SwipeRow key={row.masjidId} onRemove={() => queueRemove(row)}>
            <AzanCard
              bookmark={row}
              name={names[row.masjidId] ?? t('nearby.name')}
              nextLine={nextJamaatLine(times.filter((time) => time.masjidId === row.masjidId), clock, t)}
              onChange={(next) => void changeBookmark(next)}
            />
          </SwipeRow>
        ))}
        {session ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('auth.out')} onPress={clear} style={[styles.button, { backgroundColor: palette.white, borderColor: palette.line }]}>
            <AppText>{t('auth.out')}</AppText>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={t('auth.signIn')} onPress={promptSignIn} style={[styles.button, { backgroundColor: palette.white, borderColor: palette.line }]}>
            <AppText>{t('auth.signIn')}</AppText>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

function ChangedBanner({ label, dismissLabel, onDismiss }: { label: string; dismissLabel: string; onDismiss: () => void }) {
  const palette = useColors();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(reduced ? 1 : 0);
  const y = useSharedValue(-16);
  useEffect(() => {
    opacity.value = withTiming(1, { duration: reduced ? 0 : duration.base, easing: easing.out });
    y.value = withTiming(0, { duration: reduced ? 0 : duration.base, easing: easing.out });
  }, [opacity, reduced, y]);
  const motion = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: y.value }] }));
  const swipe = Gesture.Pan().onEnd((event) => {
    if (event.translationY < -24) runOnJS(onDismiss)();
  });
  return (
    <GestureDetector gesture={swipe}>
      <Animated.View style={[styles.bannerRow, { backgroundColor: palette.alertBg }, motion]}>
        <AppText style={{ color: palette.alertText, flex: 1 }}>{label}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={dismissLabel} onPress={onDismiss} style={styles.dismiss}>
          <AppText>{dismissLabel}</AppText>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

function SwipeRow({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
  const x = useSharedValue(0);
  const gesture = Gesture.Pan()
    .activeOffsetX([-24, 24])
    .onUpdate((event) => {
      x.value = event.translationX;
    })
    .onEnd((event) => {
      const towardStart = I18nManager.isRTL ? event.translationX > 80 : event.translationX < -80;
      if (towardStart) runOnJS(onRemove)();
      x.value = withTiming(0, { duration: duration.fast });
    });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={style}>{children}</Animated.View>
    </GestureDetector>
  );
}

function nextJamaatLine(
  rows: { prayer: string; jamaatTime: string | null }[],
  clock: '12' | '24',
  t: (key: string, options?: Record<string, unknown>) => string,
): string | null {
  const zone = deviceTimeZone();
  const upcoming = rows
    .flatMap((row) => {
      if (!row.jamaatTime) return [];
      const minutes = minutesUntil(row.jamaatTime, zone);
      if (minutes === null || minutes < 0) return [];
      return [{ prayer: row.prayer, jamaatTime: row.jamaatTime, minutes }];
    })
    .sort((left, right) => left.minutes - right.minutes)[0];
  if (!upcoming) return null;
  return `${t('card.next')} ${t(`prayers.${upcoming.prayer}`, { defaultValue: upcoming.prayer })} ${formatClock(upcoming.jamaatTime, clock)} · ${t('card.in', { count: upcoming.minutes })}`;
}

function readSync(value: unknown): {
  bookmarks: BookmarkDto[];
  times: { masjidId: string; prayer: string; jamaatTime: string | null; trustLevel: string; updatedAt: string | null }[];
} {
  const record = (value && typeof value === 'object' && 'bookmarks' in value ? value : (value as { data?: unknown })?.data) as {
    bookmarks?: BookmarkDto[];
    times?: Record<string, unknown>[];
  } | undefined;
  return {
    bookmarks: record?.bookmarks ?? [],
    times: (record?.times ?? []).map((row) => ({
      masjidId: String(row.masjidId ?? ''),
      prayer: String(row.prayer ?? ''),
      jamaatTime: row.jamaatTime ? String(row.jamaatTime) : null,
      trustLevel: String(row.trustLevel ?? 'approximate'),
      updatedAt: row.updatedAt ? String(row.updatedAt) : null,
    })),
  };
}

function readBookmark(value: unknown): BookmarkDto | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as BookmarkDto & { data?: BookmarkDto };
  return record.masjidId ? record : record.data ?? null;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 12 },
  list: { gap: 10 },
  banner: { padding: 12, borderRadius: 12 },
  bannerRow: { minHeight: touchTarget, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dismiss: { minWidth: touchTarget, minHeight: touchTarget, alignItems: 'center', justifyContent: 'center' },
  button: {
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
});
