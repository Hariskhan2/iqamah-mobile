import { useEffect, useState } from 'react';
import { track } from '@/src/shared/analytics';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Constants from 'expo-constants';
import { useSession } from '@/src/auth/session';
import { exactAlarmGranted, notificationPermission, openExactAlarmSettings } from '@/src/notifications/schedule';
import { languageNames } from '@/src/shared/i18n/languages';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
import { usePrefsStore } from '@/src/settings/prefs';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { useTabScreenInsets } from '@/src/shared/ui/screenInsets';
import { Linking } from 'react-native';

const ROWS = [
  ['/settings/prayer', 'settings.prayer', 'settings.prayerSummary'],
  ['/settings/notifications', 'settings.notifications', 'settings.notificationsSummary'],
  ['/settings/region', 'settings.region', 'settings.regionSummary'],
  ['/settings/appearance', 'settings.appearance', 'settings.appearanceSummary'],
  ['/settings/account', 'settings.account', 'settings.accountSummary'],
  ['/privacy', 'settings.privacy', 'settings.privacySummary'],
  ['/settings/about', 'settings.about', 'settings.aboutSummary'],
] as const;

export default function SettingsScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useTabScreenInsets();
  const locale = useLocaleStore((state) => state.locale);
  const unit = usePrefsStore((state) => state.unit);
  const session = useSession((state) => state.session);
  const [fixes, setFixes] = useState(0);
  const [exactOff, setExactOff] = useState(false);

  useEffect(() => {
    void track('settings_open');
    void (async () => {
      const [permission, exact] = await Promise.all([notificationPermission(), exactAlarmGranted()]);
      setExactOff(!exact);
      setFixes((permission === 'granted' ? 0 : 1) + (exact ? 0 : 1));
    })();
  }, []);

  const version = Constants.expoConfig?.version ?? '1.0.0';
  const summaries: Record<string, string> = {
    'settings.regionSummary': `${languageNames[locale]} · ${unit}`,
    'settings.accountSummary': session ? t('settings.signedIn') : t('settings.accountSummary'),
    'settings.aboutSummary': t('settings.aboutSummary', { version }),
  };

  return (
    <ScrollView style={[styles.screen, { backgroundColor: palette.sand }]} contentContainerStyle={[styles.content, insets]}>
      <AppText variant="title" accessibilityRole="header">{t('tabs.settings')}</AppText>
      {fixes > 0 ? (
        <View style={[styles.card, { backgroundColor: palette.alertBg }]}>
          <AppText style={{ color: palette.alertText }}>{t('settings.reliability')}</AppText>
          <AppText numeric style={{ color: palette.alertText }}>{t('settings.reliabilityCount', { count: fixes })}</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('notify.fix')}
            onPress={() => void (exactOff ? openExactAlarmSettings() : Linking.openSettings())}
            style={[styles.fix, { backgroundColor: palette.white }]}
          >
            <AppText>{t('notify.fix')}</AppText>
          </Pressable>
        </View>
      ) : null}
      {ROWS.map(([href, title, summary]) => (
        <Pressable
          key={href}
          accessibilityRole="button"
          onPress={() => router.push(href as Href)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed, { backgroundColor: palette.white, borderColor: palette.line }]}
        >
          <AppText>{t(title)}</AppText>
          <AppText style={{ color: palette.muted }}>{summaries[summary] ?? t(summary)}</AppText>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 10 },
  card: { borderRadius: 16, padding: 16, gap: 6 },
  fix: { minHeight: touchTarget, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  row: { minHeight: touchTarget, borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 12, gap: 4, justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.98 }] },
});
