import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { NotoNaskhArabic_400Regular } from '@expo-google-fonts/noto-naskh-arabic/400Regular';
import { NotoNastaliqUrdu_400Regular } from '@expo-google-fonts/noto-nastaliq-urdu/400Regular';
import { NotoSansBengali_400Regular } from '@expo-google-fonts/noto-sans-bengali/400Regular';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { rescheduleSavedAlerts } from '@/src/notifications/schedule';
import { readSession } from '@/src/saved/cache';
import { useSession } from '@/src/auth/session';
import '@/src/shared/i18n';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
import { colors } from '@/src/shared/theme/tokens';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const isRTL = useLocaleStore((state) => state.isRTL);
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    NotoNaskhArabic_400Regular,
    NotoNastaliqUrdu_400Regular,
    NotoSansBengali_400Regular,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  useEffect(() => {
    void readSession().then((session) => {
      if (session) useSession.setState({ session });
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void rescheduleSavedAlerts();
    });
    return () => subscription.remove();
  }, []);

  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <QueryClientProvider client={queryClient}>
    <View style={{ flex: 1, direction: isRTL ? 'rtl' : 'ltr', backgroundColor: colors.sand }}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.sand },
          headerTintColor: colors.ink,
          contentStyle: { backgroundColor: colors.sand },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </View>
    </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
