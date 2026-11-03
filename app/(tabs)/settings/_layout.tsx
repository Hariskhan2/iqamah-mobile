import { useEffect } from 'react';
import { Stack, useNavigation, useSegments } from 'expo-router';
import { useColors } from '@/src/shared/theme/useColors';
import { setTabBarHidden } from '@/src/shared/ui/tabBarVisibility';
import { onTabReselect } from '@/src/shared/ui/tabReselect';

export default function SettingsStack() {
  const palette = useColors();
  const segments = useSegments();
  const navigation = useNavigation();
  const names = segments.map((segment) => String(segment));
  const settingsAt = names.lastIndexOf('settings');
  const detail = settingsAt >= 0 && settingsAt < names.length - 1;

  useEffect(() => {
    setTabBarHidden('settings', detail);
    return () => setTabBarHidden('settings', false);
  }, [detail]);

  useEffect(
    () =>
      onTabReselect('settings', () => {
        if (navigation.canGoBack()) navigation.dispatch({ type: 'POP_TO_TOP' });
      }),
    [navigation],
  );

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: palette.sand },
        headerTintColor: palette.ink,
        contentStyle: { backgroundColor: palette.sand },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
