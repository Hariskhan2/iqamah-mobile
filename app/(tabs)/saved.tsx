import { Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { list } from '@/src/api/generated/bookmarks/bookmarks';
import type { BookmarkDto } from '@/src/api/generated/model';
import { SignInForm } from '@/src/auth/SignInForm';
import { useSession } from '@/src/auth/session';
import { colors, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

export default function SavedScreen() {
  const { t } = useTranslation();
  const session = useSession((state) => state.session);
  const clear = useSession((state) => state.clear);
  const bookmarks = useQuery({
    queryKey: ['bookmarks', session?.accessToken],
    enabled: session !== null,
    queryFn: () => list(),
  });
  const rows = readBookmarks(bookmarks.data);

  return (
    <View style={styles.screen}>
      <AppText variant="title" style={styles.title} accessibilityRole="header">
        {t('tabs.saved')}
      </AppText>
      {session ? (
        <View style={styles.list}>
          {rows.length === 0 ? <AppText style={styles.body}>{t('saved.placeholder')}</AppText> : null}
          {rows.map((row) => (
            <AppText key={row.masjidId} numeric>
              {row.masjidId}
            </AppText>
          ))}
          <Pressable accessibilityRole="button" onPress={clear} style={styles.button}>
            <AppText>{t('auth.out')}</AppText>
          </Pressable>
        </View>
      ) : (
        <SignInForm />
      )}
    </View>
  );
}

function readBookmarks(value: unknown): BookmarkDto[] {
  if (Array.isArray(value)) return value as BookmarkDto[];
  if (value && typeof value === 'object' && 'data' in value && Array.isArray(value.data)) {
    return value.data as BookmarkDto[];
  }
  return [];
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand, padding: 20, paddingTop: 64 },
  title: { color: colors.ink, marginBottom: 12 },
  body: { color: colors.muted },
  list: { gap: 10 },
  button: {
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
  },
});
