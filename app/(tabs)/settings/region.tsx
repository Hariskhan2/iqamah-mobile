import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatClock, hijriLabel, shapeDigits } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { writeMeta } from '@/src/saved/cache';
import { locales } from '@/src/shared/i18n';
import { languageNames } from '@/src/shared/i18n/languages';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppIcon } from '@/src/shared/ui/AppIcon';
import { AppText } from '@/src/shared/ui/AppText';
import { CrossFadeText } from '@/src/shared/ui/CrossFadeText';

export default function RegionSettingsScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const locale = useLocaleStore((state) => state.locale);
  const isRTL = useLocaleStore((state) => state.isRTL);
  const setLocale = useLocaleStore((state) => state.setLocale);
  const prefs = usePrefsStore();

  return (
    <ScrollView style={{ backgroundColor: palette.sand }} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      <AppText variant="title">{t('settings.region')}</AppText>
      {locales.map((code) => (
        <Choice
          key={code}
          label={languageNames[code]}
          selected={code === locale}
          onPress={() => {
            setLocale(code);
            void writeMeta('locale', code);
          }}
        />
      ))}
      {isRTL ? <AppText style={{ color: palette.alertText }}>{t('settings.restart')}</AppText> : null}
      <AppText style={{ color: palette.muted }}>{t('settings.units')}</AppText>
      <View style={styles.inline}>
        <Choice label={t('settings.kilometers')} selected={prefs.unit === 'km'} onPress={() => prefs.setUnit('km')} />
        <Choice label={t('settings.miles')} selected={prefs.unit === 'mi'} onPress={() => prefs.setUnit('mi')} />
      </View>
      <AppText style={{ color: palette.muted }}>{t('settings.clock')}</AppText>
      <View style={styles.inline}>
        <Choice label={t('settings.clock24')} selected={prefs.clock === '24'} onPress={() => prefs.setClock('24')} />
        <Choice label={t('settings.clock12')} selected={prefs.clock === '12'} onPress={() => prefs.setClock('12')} />
      </View>
      <AppText style={{ color: palette.muted }}>{t('settings.digits')}</AppText>
      <View style={styles.inline}>
        <Choice label={t('settings.western')} selected={prefs.digits === 'western'} onPress={() => prefs.setDigits('western')} />
        <Choice label={t('settings.arabicDigits')} selected={prefs.digits === 'arabic_indic'} onPress={() => prefs.setDigits('arabic_indic')} />
      </View>
      <CrossFadeText text={shapeDigits(formatClock('13:05', prefs.clock), prefs.digits)} style={{ color: palette.ink, fontSize: 22, lineHeight: 32 }} />
      <CrossFadeText text={shapeDigits('34', prefs.digits)} style={{ color: palette.ink, fontSize: 22, lineHeight: 32 }} />
      <AppText style={{ color: palette.muted }}>{t('settings.hijri')}</AppText>
      <View style={styles.stepper}>
        <Pressable accessibilityRole="button" accessibilityLabel="-" style={[styles.step, { backgroundColor: palette.white }]} onPress={() => prefs.setHijriOffset(prefs.hijriOffset - 1)}>
          <AppText numeric>-</AppText>
        </Pressable>
        <AppText numeric>{prefs.hijriOffset}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="+" style={[styles.step, { backgroundColor: palette.white }]} onPress={() => prefs.setHijriOffset(prefs.hijriOffset + 1)}>
          <AppText numeric>+</AppText>
        </Pressable>
        <AppText>{hijriLabel(prefs.hijriOffset)}</AppText>
      </View>
    </ScrollView>
  );
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const palette = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.row, { backgroundColor: selected ? palette.verifiedBg : palette.white, borderColor: palette.line, flexGrow: 1 }]}
    >
      <AppText style={{ flex: 1 }}>{label}</AppText>
      {selected ? <AppIcon name="check" color={palette.primary} size={18} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 8 },
  inline: { flexDirection: 'row', gap: 8 },
  row: { minHeight: touchTarget, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' },
  stepper: { minHeight: touchTarget, flexDirection: 'row', alignItems: 'center', gap: 12 },
  step: { minWidth: touchTarget, minHeight: touchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
});
