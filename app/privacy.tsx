import { ScrollView, Pressable, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { remove } from '@/src/api/generated/me/me';
import { useSession } from '@/src/auth/session';
import { colors, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

export default function PrivacyScreen() {
  const { t } = useTranslation();
  const session = useSession((state) => state.session);
  const clear = useSession((state) => state.clear);

  async function deleteAccount() {
    await remove();
    clear();
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('privacy.title') }} />
      <AppText>{t('privacy.location')}</AppText>
      <AppText>{t('privacy.account')}</AppText>
      <AppText>{t('privacy.notifications')}</AppText>
      {session ? (
        <Pressable accessibilityRole="button" onPress={() => void deleteAccount()} style={styles.button}>
          <AppText style={styles.buttonLabel}>{t('privacy.delete')}</AppText>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand },
  content: { padding: 20, gap: 16 },
  button: {
    minHeight: touchTarget,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { color: colors.white },
});
