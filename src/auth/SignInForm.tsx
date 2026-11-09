import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import * as AppleAuthentication from 'expo-apple-authentication';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { apple, google, login, register } from '@/src/api/generated/auth/auth';
import { buttonLayout, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { BusyLabel } from './BusyLabel';
import { Reveal } from '@/src/shared/ui/Reveal';
import { readTokens, useSession } from './session';

const credentials = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export function SignInForm({ mode = 'full' }: { mode?: 'full' | 'email' }) {
  const { t } = useTranslation();
  const palette = useColors();
  const setSession = useSession((state) => state.setSession);
  const form = useForm({ defaultValues: { email: '', password: '' } });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function emailAuth(create: boolean) {
    const parsed = credentials.safeParse(form.getValues());
    if (!parsed.success) {
      setError(t('auth.failed'));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const result = create ? await register(parsed.data) : await login(parsed.data);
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
    <Reveal>
      <View style={[styles.box, { backgroundColor: palette.white, borderColor: palette.line }]}>
        <Controller
          control={form.control}
          name="email"
          render={({ field }) => (
            <TextInput
              accessibilityLabel={t('auth.email')}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder={t('auth.email')}
              placeholderTextColor={palette.muted}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              style={[styles.input, { backgroundColor: palette.sand, color: palette.ink }]}
            />
          )}
        />
        <Controller
          control={form.control}
          name="password"
          render={({ field }) => (
            <TextInput
              accessibilityLabel={t('auth.password')}
              secureTextEntry
              placeholder={t('auth.password')}
              placeholderTextColor={palette.muted}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              style={[styles.input, { backgroundColor: palette.sand, color: palette.ink }]}
            />
          )}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          onPress={() => void emailAuth(false).catch(() => setError(t('auth.failed')))}
          disabled={busy}
          style={({ pressed }) => [styles.button, { backgroundColor: palette.primary, borderColor: palette.primary }, pressed && styles.pressed]}
        >
          <BusyLabel busy={busy} color={palette.onPrimary}>{t('auth.signIn')}</BusyLabel>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          onPress={() => void emailAuth(true).catch(() => setError(t('auth.failed')))}
          disabled={busy}
          style={[styles.secondary, { borderColor: palette.line }]}
        >
          <AppText>{t('auth.create')}</AppText>
        </Pressable>
        {mode === 'full' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          onPress={() => void withGoogle().catch(() => setError(t('auth.failed')))}
          disabled={busy}
          style={[styles.secondary, { borderColor: palette.line }]}
        >
          <AppText>{t('auth.google')}</AppText>
        </Pressable>
        ) : null}
        {mode === 'full' && Platform.OS === 'ios' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            onPress={() => void withApple().catch(() => setError(t('auth.failed')))}
            disabled={busy}
            style={[styles.secondary, { borderColor: palette.line }]}
          >
            <AppText>{t('auth.apple')}</AppText>
          </Pressable>
        ) : null}
        {error ? <AppText style={{ color: palette.alertText }}>{error}</AppText> : null}
      </View>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  box: { gap: 10, borderWidth: 1, borderRadius: 20, padding: 16 },
  input: {
    minHeight: touchTarget,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontFamily: fonts.jakarta,
    fontSize: 16,
  },
  button: {
    minHeight: buttonLayout.minHeight,
    paddingVertical: buttonLayout.paddingVertical,
    paddingHorizontal: buttonLayout.paddingHorizontal,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.98 }] },
  secondary: {
    minHeight: buttonLayout.minHeight,
    paddingVertical: buttonLayout.paddingVertical,
    paddingHorizontal: buttonLayout.paddingHorizontal,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
