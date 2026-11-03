import { Stack } from 'expo-router';
import { useColors } from '@/src/shared/theme/useColors';

export default function SettingsStack() {
  const palette = useColors();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: palette.sand },
        headerTintColor: palette.ink,
        contentStyle: { backgroundColor: palette.sand },
      }}
    />
  );
}
