import { useColorScheme } from 'react-native';
import { colors, darkColors } from './tokens';

export type Palette = { [K in keyof typeof colors]: string };

export function useColors(): Palette {
  return useColorScheme() === 'dark' ? darkColors : colors;
}
