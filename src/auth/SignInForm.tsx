import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as AppleAuthentication from 'expo-apple-authentication';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { apple, google, login, register } from '@/src/api/generated/auth/auth';
import { colors, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';
import { readTokens, useSession } from './session';

export function SignInForm() {
  const { t } = useTranslation();
  const setSession = useSession((state) => state.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function emailAuth(create: boolean) {
    setError(null);
    const result = create ? await register({ email, password }) : await login({ email, password });
    setSession(readTokens(result));
  }

  async function withGoogle() {
    setError(null);
    const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    if (!webClientId) {
      setError('Google client id is not configured');
      return;
    }
    GoogleSignin.configure({
      webClientId,
      iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    });
    const response = await GoogleSignin.signIn();
    const idToken = response.data?.idToken;
    if (!idToken) throw new Error('Google did not return a token');
    setSession(readTokens(await google({ idToken })));
  }

  async function withApple() {
    setError(null);
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
    if (!credential.identityToken) throw new Error('Apple did not return a token');
    setSession(readTokens(await apple({ identityToken: credential.identityToken })));
  }

  return (
    <View style={styles.box}>
      <TextInput
        accessibilityLabel={t('auth.email')}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder={t('auth.email')}
        placeholderTextColor={colors.muted}
        value={email}
        onChangeText={setEmail}
        style={styles.input}
      />
      <TextInput
        accessibilityLabel={t('auth.password')}
        secureTextEntry
        placeholder={t('auth.password')}
        placeholderTextColor={colors.muted}
        value={password}
        onChangeText={setPassword}
        style={styles.input}
      />
      <Pressable accessibilityRole="button" onPress={() => void emailAuth(false).catch((reason: Error) => setError(reason.message))} style={styles.button}>
        <AppText style={styles.buttonLabel}>{t('auth.signIn')}</AppText>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => void emailAuth(true).catch((reason: Error) => setError(reason.message))} style={styles.secondary}>
        <AppText>{t('auth.create')}</AppText>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => void withGoogle().catch((reason: Error) => setError(reason.message))} style={styles.secondary}>
        <AppText>{t('auth.google')}</AppText>
      </Pressable>
      {Platform.OS === 'ios' ? (
        <Pressable accessibilityRole="button" onPress={() => void withApple().catch((reason: Error) => setError(reason.message))} style={styles.secondary}>
          <AppText>{t('auth.apple')}</AppText>
        </Pressable>
      ) : null}
      {error ? <AppText style={styles.error}>{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 10 },
  input: {
    minHeight: touchTarget,
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: colors.ink,
    fontFamily: fonts.jakarta,
    fontSize: 16,
  },
  button: {
    minHeight: touchTarget,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { color: colors.white },
  secondary: {
    minHeight: touchTarget,
    backgroundColor: colors.white,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { color: colors.alertText },
});
