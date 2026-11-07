import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { promptSignIn } from '@/src/auth/sign-in-sheet';
import { useSession } from '@/src/auth/session';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { Button } from '@/src/shared/ui/Button';

export default function AccountSettingsScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const session = useSession((state) => state.session);
  const clear = useSession((state) => state.clear);

  return (
    <View style={[styles.screen, { backgroundColor: palette.sand, paddingBottom: insets.bottom + 24 }]}>
      <AppText variant="title">{t('settings.account')}</AppText>
      <AppText style={{ color: palette.muted }}>{session ? t('settings.signedIn') : t('settings.accountSummary')}</AppText>
      <Button label={session ? t('auth.out') : t('auth.signIn')} onPress={() => (session ? clear() : promptSignIn())} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, gap: 12 },
});
