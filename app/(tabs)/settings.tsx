import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppLocale, locales } from '@/src/shared/i18n';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
import { colors, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

const labels: Record<AppLocale, string> = {
  en: 'English',
  ar: 'العربية',
  ur: 'اردو',
  id: 'Indonesia',
  tr: 'Türkçe',
  fr: 'Français',
  bn: 'বাংলা',
};

export default function SettingsScreen() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const isRTL = useLocaleStore((state) => state.isRTL);
  const setLocale = useLocaleStore((state) => state.setLocale);

  return (
    <View style={styles.screen}>
      <AppText variant="title" style={styles.title} accessibilityRole="header">
        {t('tabs.settings')}
      </AppText>
      <AppText style={styles.label}>{t('settings.language')}</AppText>
      {locales.map((code) => {
        const selected = code === locale;
        return (
          <Pressable
            key={code}
            accessibilityRole="button"
            accessibilityLabel={labels[code]}
            accessibilityState={{ selected }}
            onPress={() => setLocale(code)}
            style={[styles.row, selected && styles.rowSelected]}
          >
            <AppText style={{ color: selected ? colors.white : colors.ink }}>{labels[code]}</AppText>
          </Pressable>
        );
      })}
      {isRTL ? <AppText style={styles.note}>{t('settings.restart')}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand, padding: 20, paddingTop: 64 },
  title: { color: colors.ink, marginBottom: 16 },
  label: { color: colors.muted, marginBottom: 8 },
  row: {
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  rowSelected: { backgroundColor: colors.primary },
  note: { color: colors.alertText, backgroundColor: colors.alertBg, padding: 12, borderRadius: 12, marginTop: 8 },
});
