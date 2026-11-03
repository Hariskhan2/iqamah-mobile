import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@/src/shared/analytics';
import { router, useFocusEffect, type Href } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import Constants from 'expo-constants';
import { useSession } from '@/src/auth/session';
import { reliabilityIssues, type ReliabilityIssue } from '@/src/notifications/reliability';
import { openExactAlarmSettings } from '@/src/notifications/schedule';
import { languageNames } from '@/src/shared/i18n/languages';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
import { usePrefsStore } from '@/src/settings/prefs';
import { duration, tabBar } from '@/src/shared/theme/motion';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { useTabScreenInsets } from '@/src/shared/ui/screenInsets';
import { CrossFadeText } from '@/src/shared/ui/CrossFadeText';
import { onTabReselect } from '@/src/shared/ui/tabReselect';
import { useTabBarScroll } from '@/src/shared/ui/tabBarVisibility';

const ROWS = [
  ['/settings/prayer', 'settings.prayer', 'settings.prayerSummary'],
  ['/settings/notifications', 'settings.notifications', 'settings.notificationsSummary'],
  ['/settings/region', 'settings.region', 'settings.regionSummary'],
  ['/settings/appearance', 'settings.appearance', 'settings.appearanceSummary'],
  ['/settings/account', 'settings.account', 'settings.accountSummary'],
  ['/settings/privacy', 'settings.privacy', 'settings.privacySummary'],
  ['/settings/about', 'settings.about', 'settings.aboutSummary'],
] as const;

export default function SettingsScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useTabScreenInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const onOffset = useTabBarScroll();
  useEffect(() => onTabReselect('settings', () => scroll.current?.scrollTo({ y: 0, animated: true })), []);
  const locale = useLocaleStore((state) => state.locale);
  const unit = usePrefsStore((state) => state.unit);
  const session = useSession((state) => state.session);
  const [issues, setIssues] = useState<ReliabilityIssue[]>([]);

  useFocusEffect(
    useCallback(() => {
      void track('settings_open');
      void reliabilityIssues().then(setIssues);
    }, []),
  );

  function fixIssue(issue: ReliabilityIssue) {
    if (issue === 'exact') {
      void openExactAlarmSettings().then(() => void reliabilityIssues().then(setIssues));
      return;
    }
    if (issue === 'azan') {
      router.push('/saved');
      return;
    }
    void Linking.openSettings();
  }

  const version = Constants.expoConfig?.version ?? '1.0.0';
  const summaries: Record<string, string> = {
    'settings.regionSummary': `${languageNames[locale]} · ${unit}`,
    'settings.accountSummary': session ? t('settings.signedIn') : t('settings.accountSummary'),
    'settings.aboutSummary': t('settings.aboutSummary', { version }),
  };

  return (
    <ScrollView ref={scroll} onScroll={(event) => onOffset(event.nativeEvent.contentOffset.y)} scrollEventThrottle={16} style={[styles.screen, { backgroundColor: palette.sand }]} contentContainerStyle={[styles.content, insets]}>
      <AppText variant="title" accessibilityRole="header">{t('tabs.settings')}</AppText>
      <ReliabilityCard issues={issues} onFix={fixIssue} />
      {ROWS.map(([href, title, summary]) => (
        <SettingsRow
          key={href}
          title={t(title)}
          summary={summaries[summary] ?? t(summary)}
          onPress={() => router.push(href as Href)}
        />
      ))}
    </ScrollView>
  );
}

function ReliabilityCard({ issues, onFix }: { issues: ReliabilityIssue[]; onFix: (issue: ReliabilityIssue) => void }) {
  const { t } = useTranslation();
  const palette = useColors();
  const reduced = useReducedMotion();
  const measured = useSharedValue(0);
  const progress = useSharedValue(issues.length > 0 ? 1 : 0);
  const [shown, setShown] = useState(issues.length > 0);
  useEffect(() => {
    if (issues.length > 0) {
      setShown(true);
      progress.value = withTiming(1, { duration: reduced ? 0 : duration.base });
      return;
    }
    progress.value = withTiming(0, { duration: reduced ? 0 : duration.base }, (finished) => {
      if (finished) runOnJS(setShown)(false);
    });
  }, [issues.length, progress, reduced]);
  const motion = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (progress.value - 1) * measured.value }],
  }));
  if (!shown) return null;
  return (
    <Animated.View
      onLayout={(event) => {
        measured.value = event.nativeEvent.layout.height;
      }}
      style={[styles.card, { backgroundColor: palette.alertBg }, motion]}
    >
      <AppText style={{ color: palette.alertText }}>{t('settings.reliability')}</AppText>
      <AppText numeric style={{ color: palette.alertText }}>{t('settings.reliabilityCount', { count: issues.length })}</AppText>
      {issues.map((issue) => (
        <View key={issue} style={styles.issue}>
          <AppText style={{ color: palette.alertText, flex: 1 }}>{t(`settings.issues.${issue}`)}</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel={t('notify.fix')} onPress={() => onFix(issue)} style={[styles.fix, { backgroundColor: palette.white }]}>
            <AppText>{t('notify.fix')}</AppText>
          </Pressable>
        </View>
      ))}
    </Animated.View>
  );
}

function SettingsRow({ title, summary, onPress }: { title: string; summary: string; onPress: () => void }) {
  const palette = useColors();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      onPressIn={() => {
        scale.value = withTiming(tabBar.cardPress, { duration: reduced ? 0 : duration.instant });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: reduced ? 0 : duration.instant });
      }}
      onPress={onPress}
    >
      <Animated.View style={[styles.row, motion, { backgroundColor: palette.white, borderColor: palette.line }]}>
        <AppText>{title}</AppText>
        <CrossFadeText text={summary} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 10 },
  card: { borderRadius: 16, padding: 16, gap: 6 },
  issue: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fix: { minHeight: touchTarget, minWidth: touchTarget, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  row: { minHeight: touchTarget, borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 12, gap: 4, justifyContent: 'center' },
  });
