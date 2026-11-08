import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { NotoNaskhArabic_400Regular } from '@expo-google-fonts/noto-naskh-arabic/400Regular';
import { NotoNastaliqUrdu_400Regular } from '@expo-google-fonts/noto-nastaliq-urdu/400Regular';
import { NotoSansBengali_400Regular } from '@expo-google-fonts/noto-sans-bengali/400Regular';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Redirect, Stack, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as DevMenu from 'expo-dev-menu';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { AppState, Image, Platform, StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Toaster } from 'sonner-native';
import { useColorScheme as useNativeWindScheme } from 'nativewind';
import 'react-native-reanimated';
import '../global.css';
import * as Localization from 'expo-localization';
import { rescheduleSavedAlerts } from '@/src/notifications/schedule';
import { readBookmarks, readMeta, readSession } from '@/src/saved/cache';
import { useSavedCount } from '@/src/saved/count';
import { usePlaceStore, type Place } from '@/src/location/place-store';
import { SignInSheet } from '@/src/auth/SignInSheet';
import { useSession } from '@/src/auth/session';
import '@/src/shared/i18n';
import { locales, type AppLocale } from '@/src/shared/i18n';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
import { maybeAskForReview } from '@/src/shared/analytics';
import { useOnboarding } from '@/src/shared/onboarding';
import { usePrefsStore } from '@/src/settings/prefs';
import { duration, easing } from '@/src/shared/theme/motion';
import { colors } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const isRTL = useLocaleStore((state) => state.isRTL);
  const palette = useColors();
  const splashOpacity = useSharedValue(1);
  const splashStyle = useAnimatedStyle(() => ({ opacity: splashOpacity.value }));
  const seen = useOnboarding((state) => state.seen);
  const theme = usePrefsStore((state) => state.theme);
  const systemScheme = useColorScheme();
  const dark = theme === 'dark' || (theme === 'system' && systemScheme === 'dark');
  const reduced = useReducedMotion();
  const { setColorScheme } = useNativeWindScheme();
  const applyScheme = useRef(setColorScheme);
  applyScheme.current = setColorScheme;
  useEffect(() => {
    applyScheme.current(dark ? 'dark' : 'light');
  }, [dark]);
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
    void (async () => {
      const [seen, stored, savedPlace, theme] = await Promise.all([readMeta('welcome_done'), readMeta('locale'), readMeta('place'), readMeta('theme')]);
      if (theme === 'system' || theme === 'light' || theme === 'dark') usePrefsStore.getState().setTheme(theme);
      if (savedPlace) {
        try {
          const place = JSON.parse(savedPlace) as Place;
          if (typeof place.lat === 'number' && typeof place.lng === 'number' && typeof place.label === 'string') {
            usePlaceStore.getState().setPlace(place);
          }
        } catch {
          // A bad saved place falls through to search.
        }
      }
      const detected = Localization.getLocales()[0]?.languageCode;
      const next = stored ?? detected;
      if (next && (locales as readonly string[]).includes(next)) {
        useLocaleStore.getState().setLocale(next as AppLocale);
      }
      useOnboarding.getState().setSeen(seen === '1');
    })();
  }, []);

  useEffect(() => {
    if (!loaded || seen === null) return;
    void SplashScreen.hideAsync();
    splashOpacity.value = withTiming(0, { duration: duration.base, easing: easing.out });
  }, [loaded, seen, splashOpacity]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    DevMenu.setToolsButtonVisible(false);
  }, []);

  useEffect(() => {
    void readSession().then((session) => {
      if (session) useSession.setState({ session });
    });
    void readBookmarks().then((rows) => useSavedCount.getState().setCount(rows.length));
    void maybeAskForReview();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void rescheduleSavedAlerts();
    });
    return () => subscription.remove();
  }, []);

  if (!loaded || seen === null) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <KeyboardProvider>
    <SafeAreaProvider>
    <QueryClientProvider client={queryClient}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <View className="flex-1 bg-sand dark:bg-sand-dark" style={{ direction: isRTL ? 'rtl' : 'ltr' }}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.sand },
          headerTintColor: palette.ink,
          contentStyle: { backgroundColor: palette.sand },
        }}
      >
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      {seen === false ? <Redirect href={'/welcome' as Href} /> : null}
      <SignInSheet />
      <Toaster
        position="bottom-center"
        duration={3000}
        theme={dark ? 'dark' : 'light'}
        swipeToDismissDirection="left"
        animation={reduced ? { enter: FadeIn.duration(0), exit: FadeOut.duration(0) } : undefined}
        toastOptions={{
          style: { backgroundColor: colors.ink, borderRadius: 16 },
          titleStyle: { color: colors.white },
          actionButtonStyle: { minHeight: 44, minWidth: 44 },
        }}
      />
      <Animated.View pointerEvents="none" style={[styles.splash, splashStyle, { backgroundColor: palette.primary }]}>
        <Image source={require('../assets/brand/adaptive-foreground.png')} style={styles.mark} resizeMode="contain" />
      </Animated.View>
    </View>
    </QueryClientProvider>
    </SafeAreaProvider>
    </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splash: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { width: 120, height: 120 },
});
