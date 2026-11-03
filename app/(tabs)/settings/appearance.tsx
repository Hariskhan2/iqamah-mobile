import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { writeMeta } from '@/src/saved/cache';
import { usePrefsStore } from '@/src/settings/prefs';
import { haptic } from '@/src/shared/haptics';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppIcon } from '@/src/shared/ui/AppIcon';
import { AppText } from '@/src/shared/ui/AppText';

const THEMES = ['system', 'light', 'dark'] as const;

export default function AppearanceSettingsScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const theme = usePrefsStore((state) => state.theme);
  const setTheme = usePrefsStore((state) => state.setTheme);
  const haptics = usePrefsStore((state) => state.haptics);
  const setHaptics = usePrefsStore((state) => state.setHaptics);

  return (
    <ScrollView style={{ backgroundColor: palette.sand }} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      <AppText variant="title">{t('settings.appearance')}</AppText>
      {THEMES.map((item) => {
        const selected = theme === item;
        return (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              setTheme(item);
              void writeMeta('theme', item);
            }}
            style={[styles.row, { backgroundColor: selected ? palette.verifiedBg : palette.white, borderColor: palette.line }]}
          >
            <AppText style={{ flex: 1 }}>{t(`settings.themes.${item}`)}</AppText>
            {selected ? <AppIcon name="check" color={palette.primary} size={18} /> : null}
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: haptics }}
        onPress={() => {
          const next = !haptics;
          setHaptics(next);
          if (next) haptic('light');
        }}
        style={[styles.row, { backgroundColor: palette.white, borderColor: palette.line }]}
      >
        <AppText style={{ flex: 1 }}>{t('settings.haptics')}</AppText>
        <AppText style={{ color: palette.muted }}>{haptics ? t('settings.on') : t('settings.off')}</AppText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 8 },
  row: { minHeight: touchTarget, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' },
});
