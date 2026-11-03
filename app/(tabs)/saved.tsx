import { useEffect, useRef, useState, type ReactNode } from 'react';
import { I18nManager, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { removeBookmark, save, sync } from '@/src/api/generated/bookmarks/bookmarks';
import type { BookmarkDto } from '@/src/api/generated/model';
import { SignInForm } from '@/src/auth/SignInForm';
import { promptSignIn } from '@/src/auth/sign-in-sheet';
import { useSession } from '@/src/auth/session';
import { haptic } from '@/src/shared/haptics';
import { duration, easing } from '@/src/shared/theme/motion';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { isStale, readBookmarks, readMasjidNames, readSyncedAt, saveLocalBookmark, writeBookmarks, writePrayerCache } from '@/src/saved/cache';
import { useSavedCount } from '@/src/saved/count';
import { rescheduleSavedAlerts } from '@/src/notifications/schedule';
import { AzanCard } from '@/src/saved/AzanCard';
import { useTabScreenInsets } from '@/src/shared/ui/screenInsets';

export default function SavedScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useTabScreenInsets();
  const session = useSession((state) => state.session);
  const clear = useSession((state) => state.clear);
  const setCount = useSavedCount((state) => state.setCount);
  const [rows, setRows] = useState<BookmarkDto[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [stale, setStale] = useState(false);
  const [changed, setChanged] = useState(false);
  const [removed, setRemoved] = useState<BookmarkDto | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void readBookmarks().then((cached) => {
      setRows(cached);
      setCount(cached.length);
    });
    void readMasjidNames().then(setNames);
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

  async function update(next: BookmarkDto) {
    if (!session) {
      const previous = rows;
      setRows(rows.map((row) => (row.masjidId === next.masjidId ? next : row)));
      try {
        await saveLocalBookmark(next, names[next.masjidId] ?? next.masjidId);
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
    }
  }

  function queueRemove(row: BookmarkDto) {
    setRows((current) => current.filter((item) => item.masjidId !== row.masjidId));
    setRemoved(row);
    setCount(Math.max(0, useSavedCount.getState().count - 1));
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => {
      void removeBookmark(row.masjidId);
      setRemoved(null);
    }, 5000);
  }

  function undo() {
    if (!removed) return;
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setRows((current) => [...current, removed]);
    setCount(useSavedCount.getState().count + 1);
    setRemoved(null);
  }

  return (
    <ScrollView style={[styles.screen, { backgroundColor: palette.sand }]} contentContainerStyle={[styles.content, insets]}>
      <AppText variant="title" accessibilityRole="header">{t('tabs.saved')}</AppText>
      {stale ? <AppText style={[styles.banner, { color: palette.alertText, backgroundColor: palette.alertBg }]}>{failure ?? t('saved.stale')} {syncedAt ? t('common.lastUpdated') : ''}</AppText> : null}
      {changed ? <ChangedBanner label={t('saved.changed')} dismissLabel={t('common.dismiss')} onDismiss={() => setChanged(false)} /> : null}
      {session ? (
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
              <AzanCard bookmark={row} name={names[row.masjidId] ?? t('nearby.name')} onChange={(next) => void update(next)} />
            </SwipeRow>
          ))}
          {removed ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.undo')} onPress={undo} style={[styles.button, { backgroundColor: palette.alertBg }]}>
              <AppText>{t('common.removed')} · {t('common.undo')}</AppText>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel={t('auth.out')} onPress={clear} style={[styles.button, { backgroundColor: palette.white, borderColor: palette.line }]}>
            <AppText>{t('auth.out')}</AppText>
          </Pressable>
        </View>
      ) : (
        <SignInForm />
      )}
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
