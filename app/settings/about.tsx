import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Constants from 'expo-constants';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';

export default function AboutScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return (
    <View style={[styles.screen, { backgroundColor: palette.sand }]}>
      <AppText variant="title">{t('settings.about')}</AppText>
      <AppText style={{ color: palette.muted }}>{t('settings.aboutBody')}</AppText>
      <AppText numeric>{t('settings.aboutSummary', { version })}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, gap: 12 },
});
