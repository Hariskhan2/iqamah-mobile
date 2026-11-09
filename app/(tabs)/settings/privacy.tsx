import { ScrollView, Pressable, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { remove } from '@/src/api/generated/me/me';
import { useSession } from '@/src/auth/session';
import { buttonLayout } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';

export default function PrivacyScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const session = useSession((state) => state.session);
  const clear = useSession((state) => state.clear);

  async function deleteAccount() {
    await remove();
    clear();
  }

  return (
    <ScrollView style={[styles.screen, { backgroundColor: palette.sand }]} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('privacy.title') }} />
      <AppText>{t('privacy.location')}</AppText>
      <AppText>{t('privacy.account')}</AppText>
      <AppText>{t('privacy.notifications')}</AppText>
      {session ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('privacy.delete')} onPress={() => void deleteAccount()} style={[styles.button, { backgroundColor: palette.primary }]}>
          <AppText style={{ color: palette.onPrimary }}>{t('privacy.delete')}</AppText>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, gap: 16 },
  button: {
    minHeight: buttonLayout.minHeight,
    paddingVertical: buttonLayout.paddingVertical,
    paddingHorizontal: buttonLayout.paddingHorizontal,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
