import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deviceApproximate } from '@/src/masjid/approximate';
import { usePlaceStore } from '@/src/location/place-store';
import { formatClock } from '@/src/settings/format';
import { methods, usePrefsStore, type MethodId } from '@/src/settings/prefs';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { Pressable } from 'react-native';

const HIGH = ['middle_of_night', 'seventh', 'twilight_angle'] as const;

export default function PrayerSettingsScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const prefs = usePrefsStore();
  const place = usePlaceStore((state) => state.place);
  const recommended = recommendedMethod();
  const preview = deviceApproximate({
    lat: place?.lat ?? 24.86,
    lng: place?.lng ?? 67.01,
    iso2: 'PK',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi',
    method: prefs.method ?? recommended,
    asr: prefs.asr,
    highLat: prefs.highLat,
    adjustments: prefs.adjustments,
  });

  return (
    <ScrollView style={{ backgroundColor: palette.sand }} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      <AppText variant="title">{t('settings.prayer')}</AppText>
      {methods.map((method) => {
        const selected = prefs.method === method || (prefs.method === null && method === recommended);
        return (
          <Pressable
            key={method}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => prefs.setMethod(method)}
            style={[styles.row, { backgroundColor: selected ? palette.verifiedBg : palette.white, borderColor: palette.line }]}
          >
            <AppText>{t(`settings.methods.${method}`)}</AppText>
            <AppText style={{ color: palette.muted }}>{t(`settings.methodWho.${method}`)}</AppText>
            {method === recommended ? <AppText style={{ color: palette.primary }}>{t('settings.recommended')}</AppText> : null}
          </Pressable>
        );
      })}
      <AppText style={{ color: palette.muted }}>{t('settings.asr')}</AppText>
      <View style={styles.inline}>
        <Choice label={t('settings.asrStandard')} selected={(prefs.asr ?? 'standard') === 'standard'} onPress={() => prefs.setAsr('standard')} />
        <Choice label={t('settings.asrHanafi')} selected={prefs.asr === 'hanafi'} onPress={() => prefs.setAsr('hanafi')} />
      </View>
      <AppText style={{ color: palette.muted }}>{t('settings.highLat')}</AppText>
      {HIGH.map((rule) => (
        <Choice key={rule} label={t(`settings.high.${rule}`)} selected={prefs.highLat === rule} onPress={() => prefs.setHighLat(rule)} />
      ))}
      <AppText style={{ color: palette.muted }}>{t('settings.adjustments')}</AppText>
      {(Object.keys(prefs.adjustments) as (keyof typeof prefs.adjustments)[]).map((key) => (
        <View key={key} style={styles.stepper}>
          <AppText style={styles.stepLabel}>{t(`prayers.${key === 'dhuhr' ? 'dhuhr' : key}`)}</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel="-" style={[styles.step, { backgroundColor: palette.white }]} onPress={() => prefs.bumpAdjustment(key, -1)}>
            <AppText numeric>-</AppText>
          </Pressable>
          <AppText numeric>{prefs.adjustments[key]}</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel="+" style={[styles.step, { backgroundColor: palette.white }]} onPress={() => prefs.bumpAdjustment(key, 1)}>
            <AppText numeric>+</AppText>
          </Pressable>
        </View>
      ))}
      <AppText style={{ color: palette.muted }}>{t('settings.preview')}</AppText>
      <AppText style={{ color: palette.muted }}>{t('settings.previewWhy')}</AppText>
      {preview.map((row) => (
        <AppText key={row.prayer} numeric>
          {t(`prayers.${row.prayer}`, { defaultValue: row.prayer })} {formatClock(row.azanTime, prefs.clock)} · {t('detail.approximate')}
        </AppText>
      ))}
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
      <AppText>{label}</AppText>
    </Pressable>
  );
}

function recommendedMethod(): MethodId {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  if (zone.startsWith('Asia/Karachi') || zone.startsWith('Asia/Dhaka')) return 'karachi';
  if (zone.startsWith('Asia/Jakarta') || zone.startsWith('Asia/Singapore') || zone.startsWith('Asia/Kuala_Lumpur')) return 'singapore';
  if (zone.startsWith('Asia/Riyadh') || zone.startsWith('Asia/Makkah')) return 'umm_al_qura';
  if (zone.startsWith('Africa/Cairo')) return 'egyptian';
  if (zone.startsWith('America/')) return 'isna';
  return 'mwl';
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 8 },
  row: { minHeight: touchTarget, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center', gap: 2 },
  inline: { flexDirection: 'row', gap: 8 },
  stepper: { minHeight: touchTarget, flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepLabel: { flex: 1 },
  step: { minWidth: touchTarget, minHeight: touchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
});
