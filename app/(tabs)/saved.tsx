import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

export default function SavedScreen() {
  const { t } = useTranslation();
  return (
    <View style={styles.screen}>
      <AppText variant="title" style={styles.title} accessibilityRole="header">
        {t('tabs.saved')}
      </AppText>
      <AppText style={styles.body}>{t('saved.placeholder')}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand, padding: 20, paddingTop: 64 },
  title: { color: colors.ink, marginBottom: 12 },
  body: { color: colors.muted },
});
