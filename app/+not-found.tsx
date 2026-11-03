import { Link, Stack } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';

export default function NotFoundScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  return (
    <>
      <Stack.Screen options={{ title: t('notFound.title') }} />
      <Link href="/" style={[styles.container, { backgroundColor: palette.sand }]}>
        <AppText variant="title">{t('notFound.title')}</AppText>
        <AppText style={{ color: palette.primary }}>{t('notFound.home')}</AppText>
      </Link>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
});
