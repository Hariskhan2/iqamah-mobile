import * as AppleAuthentication from 'expo-apple-authentication';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { apple, google } from '@/src/api/generated/auth/auth';
import i18n from '@/src/shared/i18n';
import { readTokens, useSession } from './session';

export async function googleSignIn(): Promise<void> {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) throw new Error(i18n.t('auth.missingGoogle'));
  GoogleSignin.configure({
    webClientId,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  });
  const response = await GoogleSignin.signIn();
  const idToken = response.data?.idToken;
  if (!idToken) throw new Error('missing token');
  useSession.getState().setSession(readTokens(await google({ idToken })));
}

export async function appleSignIn(): Promise<void> {
  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
  });
  if (!credential.identityToken) throw new Error('missing token');
  useSession.getState().setSession(readTokens(await apple({ identityToken: credential.identityToken })));
}
