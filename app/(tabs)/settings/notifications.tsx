import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useColors } from '@/src/shared/theme/useColors';
import { touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

export default function NotificationSettingsScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  return (
    <View style={[styles.screen, { backgroundColor: palette.sand }]}>
      <AppText variant="title">{t('settings.notifications')}</AppText>
      <AppText style={{ color: palette.muted }}>{t('settings.notificationsSummary')}</AppText>
      <Pressable accessibilityRole="button" onPress={() => router.push('/saved')} style={({ pressed }) => [styles.button, pressed && styles.pressed, { backgroundColor: palette.primary }]}>
        <AppText style={{ color: palette.onPrimary }}>{t('tabs.saved')}</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, gap: 12 },
  button: { minHeight: touchTarget, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.98 }] },
});
