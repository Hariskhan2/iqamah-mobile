import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { save, sync } from '@/src/api/generated/bookmarks/bookmarks';
import type { BookmarkDto } from '@/src/api/generated/model';
import { SignInForm } from '@/src/auth/SignInForm';
import { useSession } from '@/src/auth/session';
import { isStale, readBookmarks, readSyncedAt, writeBookmarks, writePrayerCache } from '@/src/saved/cache';
import { rescheduleSavedAlerts } from '@/src/notifications/schedule';
import { AzanCard } from '@/src/saved/AzanCard';
import { colors, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

export default function SavedScreen() {
  const { t } = useTranslation();
  const session = useSession((state) => state.session);
  const clear = useSession((state) => state.clear);
  const [rows, setRows] = useState<BookmarkDto[]>([]);
  const [stale, setStale] = useState(false);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    void readBookmarks().then(setRows);
    void readSyncedAt().then((syncedAt) => setStale(isStale(syncedAt)));
  }, [session?.accessToken]);

  useEffect(() => {
    if (!session) return;
    void sync()
      .then(async (result) => {
        const body = readSync(result);
        setRows(body.bookmarks);
        setStale(false);
        setChanged(body.times.some((row) => row.updatedAt !== null && Date.now() - Date.parse(row.updatedAt) < 24 * 60 * 60 * 1000));
        await writeBookmarks(body.bookmarks);
        await writePrayerCache(body.times);
        await rescheduleSavedAlerts();
      })
      .catch(async () => {
        const syncedAt = await readSyncedAt();
        setStale(isStale(syncedAt));
      });
  }, [session]);

  async function update(next: BookmarkDto) {
    const saved = readBookmark(await save(next)) ?? next;
    const updated = rows.map((row) => (row.masjidId === saved.masjidId ? saved : row));
    setRows(updated);
    await writeBookmarks(updated);
    await rescheduleSavedAlerts();
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <AppText variant="title" accessibilityRole="header">
        {t('tabs.saved')}
      </AppText>
      {stale ? <AppText style={styles.banner}>{t('saved.stale')}</AppText> : null}
      {changed ? <AppText style={styles.banner}>{t('saved.changed')}</AppText> : null}
      {session ? (
        <View style={styles.list}>
          {rows.length === 0 ? <AppText style={styles.body}>{t('saved.placeholder')}</AppText> : null}
          {rows.map((row) => (
            <AzanCard key={row.masjidId} bookmark={row} onChange={(next) => void update(next)} />
          ))}
          <Pressable accessibilityRole="button" onPress={clear} style={styles.button}>
            <AppText>{t('auth.out')}</AppText>
          </Pressable>
        </View>
      ) : (
        <SignInForm />
      )}
    </ScrollView>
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
  screen: { flex: 1, backgroundColor: colors.sand },
  content: { padding: 20, paddingTop: 64, gap: 12 },
  body: { color: colors.muted },
  list: { gap: 10 },
  banner: { color: colors.alertText, backgroundColor: colors.alertBg, padding: 12, borderRadius: 12 },
  button: {
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
  },
});
