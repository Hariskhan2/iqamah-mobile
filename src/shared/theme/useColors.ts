import { useColorScheme } from 'react-native';
import { usePrefsStore } from '@/src/settings/prefs';
import { colors, darkColors } from './tokens';

export type Palette = { [K in keyof typeof colors]: string };

export function useColors(): Palette {
  const theme = usePrefsStore((state) => state.theme);
  const system = useColorScheme();
  const dark = theme === 'dark' || (theme === 'system' && system === 'dark');
  return dark ? darkColors : colors;
}
