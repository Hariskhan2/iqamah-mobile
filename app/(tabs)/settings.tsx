import { useEffect, type ReactNode } from 'react';
import { router } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { deviceApproximate } from '@/src/masjid/approximate';
import { usePlaceStore } from '@/src/location/place-store';
import { formatClock, hijriLabel } from '@/src/settings/format';
import { methods, usePrefsStore } from '@/src/settings/prefs';
import { AppLocale, locales } from '@/src/shared/i18n';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
import { haptic } from '@/src/shared/haptics';
import { duration } from '@/src/shared/theme/motion';
import { colors, touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppIcon } from '@/src/shared/ui/AppIcon';
import { AppText } from '@/src/shared/ui/AppText';
import { useTabScreenInsets } from '@/src/shared/ui/screenInsets';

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
  const prefs = usePrefsStore();
  const place = usePlaceStore((state) => state.place);
  const palette = useColors();
  const insets = useTabScreenInsets();
  const reduced = useReducedMotion();
  const fade = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    fade.value = withSequence(
      withTiming(0.45, { duration: duration.instant }),
      withTiming(1, { duration: duration.fast }),
    );
  }, [fade, locale, prefs.unit, reduced]);
  const crossfade = useAnimatedStyle(() => ({ opacity: fade.value }));
  const preview = deviceApproximate({
    lat: place?.lat ?? 24.86,
    lng: place?.lng ?? 67.01,
    iso2: 'PK',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi',
    method: prefs.method ?? 'karachi',
    asr: prefs.asr,
    highLat: prefs.highLat,
    adjustments: prefs.adjustments,
  }).find((row) => row.prayer === 'fajr');

  return (
    <ScrollView style={[styles.screen, { backgroundColor: palette.sand }]} contentContainerStyle={[styles.content, insets]}>
      <Animated.View style={[crossfade, styles.fade]}>
      <AppText variant="title" accessibilityRole="header">{t('tabs.settings')}</AppText>
      <AppText style={styles.label}>{t('settings.haptics')}</AppText>
      <Choice
        label={t('settings.haptics')}
        selected={prefs.haptics}
        onPress={() => {
          const next = !prefs.haptics;
          prefs.setHaptics(next);
          if (next) haptic('light');
        }}
      />
      <AppText style={styles.label}>{t('settings.language')}</AppText>
      {locales.map((code) => (
        <Choice key={code} label={labels[code]} selected={code === locale} onPress={() => setLocale(code)} />
      ))}
      {isRTL ? <AppText style={styles.note}>{t('settings.restart')}</AppText> : null}
      <AppText style={styles.label}>{t('settings.units')}</AppText>
      <Row>
        <Choice label="km" selected={prefs.unit === 'km'} onPress={() => prefs.setUnit('km')} />
        <Choice label="mi" selected={prefs.unit === 'mi'} onPress={() => prefs.setUnit('mi')} />
      </Row>
      <AppText style={styles.label}>{t('settings.clock')}</AppText>
      <Row>
        <Choice label="24" selected={prefs.clock === '24'} onPress={() => prefs.setClock('24')} />
        <Choice label="12" selected={prefs.clock === '12'} onPress={() => prefs.setClock('12')} />
      </Row>
      <AppText style={styles.label}>{t('settings.method')}</AppText>
      {methods.map((method) => (
        <Choice key={method} label={method} selected={prefs.method === method} onPress={() => prefs.setMethod(method)} />
      ))}
      <AppText style={styles.label}>{t('settings.asr')}</AppText>
      <Row>
        <Choice label="standard" selected={prefs.asr === 'standard'} onPress={() => prefs.setAsr('standard')} />
        <Choice label="hanafi" selected={prefs.asr === 'hanafi'} onPress={() => prefs.setAsr('hanafi')} />
      </Row>
      <AppText style={styles.label}>{t('settings.highLat')}</AppText>
      {(['middle_of_night', 'seventh', 'twilight_angle'] as const).map((rule) => (
        <Choice key={rule} label={rule} selected={prefs.highLat === rule} onPress={() => prefs.setHighLat(rule)} />
      ))}
      <AppText style={styles.label}>{t('settings.adjustments')}</AppText>
      {(Object.keys(prefs.adjustments) as (keyof typeof prefs.adjustments)[]).map((key) => (
        <View key={key} style={styles.stepper}>
          <AppText>{key}</AppText>
          <Pressable accessibilityRole="button" style={styles.step} onPress={() => prefs.bumpAdjustment(key, -1)}>
            <AppText numeric>-</AppText>
          </Pressable>
          <AppText numeric>{prefs.adjustments[key]}</AppText>
          <Pressable accessibilityRole="button" style={styles.step} onPress={() => prefs.bumpAdjustment(key, 1)}>
            <AppText numeric>+</AppText>
          </Pressable>
        </View>
      ))}
      <AppText style={styles.label}>{t('settings.digits')}</AppText>
      <Row>
        <Choice label="western" selected={prefs.digits === 'western'} onPress={() => prefs.setDigits('western')} />
        <Choice label="arabic" selected={prefs.digits === 'arabic_indic'} onPress={() => prefs.setDigits('arabic_indic')} />
      </Row>
      <AppText style={styles.label}>{t('settings.hijri')}</AppText>
      <View style={styles.stepper}>
        <Pressable accessibilityRole="button" style={styles.step} onPress={() => prefs.setHijriOffset(prefs.hijriOffset - 1)}>
          <AppText numeric>-</AppText>
        </Pressable>
        <AppText numeric>{prefs.hijriOffset}</AppText>
        <Pressable accessibilityRole="button" style={styles.step} onPress={() => prefs.setHijriOffset(prefs.hijriOffset + 1)}>
          <AppText numeric>+</AppText>
        </Pressable>
        <AppText>{hijriLabel(prefs.hijriOffset)}</AppText>
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/privacy')} style={styles.row}>
        <AppText>{t('privacy.title')}</AppText>
      </Pressable>
      {Platform.OS === 'android' ? <AppText style={styles.note}>{t('notifications.oem')}</AppText> : null}
      <AppText style={styles.label}>{t('settings.preview')}</AppText>
      <AppText numeric>
        {preview ? `${formatClock(preview.azanTime, prefs.clock)} · ${t('detail.approximate')}` : ''}
      </AppText>
      </Animated.View>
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
      style={[styles.row, { backgroundColor: selected ? palette.verifiedBg : palette.white, borderColor: palette.line }]}
    >
      <AppText style={{ color: selected ? palette.primary : palette.ink, flex: 1 }}>{label}</AppText>
      {selected ? <AppIcon name="check" color={palette.primary} size={18} /> : null}
    </Pressable>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <View style={styles.inline}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 8 },
  fade: { gap: 8 },
  label: { color: colors.muted, marginTop: 12 },
  inline: { flexDirection: 'row', gap: 8 },
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    flexGrow: 1,
  },
  note: { color: colors.alertText, backgroundColor: colors.alertBg, padding: 12, borderRadius: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  step: {
    minWidth: touchTarget,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
  },
});
