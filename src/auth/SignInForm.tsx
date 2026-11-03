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
  const [busy, setBusy] = useState(false);

  async function emailAuth(create: boolean) {
    setError(null);
    setBusy(true);
    try {
      const result = create ? await register({ email, password }) : await login({ email, password });
      setSession(readTokens(result));
    } finally {
      setBusy(false);
    }
  }

  async function withGoogle() {
    setError(null);
    const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    if (!webClientId) {
      setError(t('auth.missingGoogle'));
      return;
    }
    setBusy(true);
    try {
      GoogleSignin.configure({
        webClientId,
        iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
      });
      const response = await GoogleSignin.signIn();
      const idToken = response.data?.idToken;
      if (!idToken) throw new Error('missing token');
      setSession(readTokens(await google({ idToken })));
    } finally {
      setBusy(false);
    }
  }

  async function withApple() {
    setError(null);
    setBusy(true);
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
      });
      if (!credential.identityToken) throw new Error('missing token');
      setSession(readTokens(await apple({ identityToken: credential.identityToken })));
    } finally {
      setBusy(false);
    }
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
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        onPress={() => void emailAuth(false).catch(() => setError(t('auth.failed')))}
        disabled={busy}
        style={[styles.button, busy && styles.busy]}
      >
        <AppText style={styles.buttonLabel}>{t('auth.signIn')}</AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        onPress={() => void emailAuth(true).catch(() => setError(t('auth.failed')))}
        disabled={busy}
        style={[styles.secondary, busy && styles.busy]}
      >
        <AppText>{t('auth.create')}</AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        onPress={() => void withGoogle().catch(() => setError(t('auth.failed')))}
        disabled={busy}
        style={[styles.secondary, busy && styles.busy]}
      >
        <AppText>{t('auth.google')}</AppText>
      </Pressable>
      {Platform.OS === 'ios' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          onPress={() => void withApple().catch(() => setError(t('auth.failed')))}
          disabled={busy}
          style={[styles.secondary, busy && styles.busy]}
        >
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
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  busy: { backgroundColor: colors.sand, borderWidth: 1, borderColor: colors.muted },
  error: { color: colors.alertText },
});
