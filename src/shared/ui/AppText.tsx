import { Text, TextProps, TextStyle } from 'react-native';
import { shapeDigits } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { fonts } from '@/src/shared/theme/tokens';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';

type Props = TextProps & {
  numeric?: boolean;
  variant?: 'body' | 'title';
};

export function AppText({ numeric, variant = 'body', style, children, ...rest }: Props) {
  const locale = useLocaleStore((state) => state.locale);
  const digits = usePrefsStore((state) => state.digits);
  const shaped =
    numeric && (typeof children === 'string' || typeof children === 'number')
      ? shapeDigits(String(children), digits)
      : children;
  const fontFamily = numeric ? fonts.jakarta : fontFor(locale);
  const lineHeight = locale === 'ur' && !numeric ? 32 : undefined;
  const textStyle: TextStyle = {
    fontFamily,
    fontSize: variant === 'title' ? 22 : 16,
    lineHeight: variant === 'title' && locale === 'ur' && !numeric ? 40 : lineHeight,
  };
  return <Text style={[textStyle, style]} {...rest}>{shaped}</Text>;
}

function fontFor(locale: string): string {
  if (locale === 'ar') return fonts.naskh;
  if (locale === 'ur') return fonts.nastaliq;
  if (locale === 'bn') return fonts.bengali;
  return fonts.jakarta;
}
