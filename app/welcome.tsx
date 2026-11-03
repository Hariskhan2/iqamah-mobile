import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { writeMeta } from '@/src/saved/cache';
import { useOnboarding } from '@/src/shared/onboarding';
import { AppLocale, locales } from '@/src/shared/i18n';
import { languageNames } from '@/src/shared/i18n/languages';
import { useLocaleStore } from '@/src/shared/i18n/locale-store';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { MasjidPin } from '@/src/shared/ui/MasjidPin';

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);
  const [picking, setPicking] = useState(false);

  async function choose(next: AppLocale) {
    setLocale(next);
    await writeMeta('locale', next);
    setPicking(false);
  }

  async function enter() {
    await writeMeta('welcome_done', '1');
    useOnboarding.getState().setSeen(true);
    router.replace('/');
  }

  return (
    <View style={[styles.screen, { backgroundColor: palette.sand, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.art} accessibilityElementsHidden>
        <Svg width={180} height={180}>
          <Circle cx={90} cy={90} r={78} fill={palette.verifiedBg} />
          <Circle cx={90} cy={90} r={48} fill={palette.white} />
        </Svg>
        <View style={styles.pin}>
          <MasjidPin />
        </View>
      </View>
      <AppText variant="title" style={styles.title}>
        {t('welcome.title')}
      </AppText>
      <AppText style={[styles.body, { color: palette.muted }]}>
        {t('welcome.body')}
      </AppText>
      {picking ? (
        <ScrollView style={styles.list}>
          {locales.map((code) => {
            const selected = code === locale;
            return (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => void choose(code)}
                style={[styles.language, { borderColor: palette.line, backgroundColor: selected ? palette.verifiedBg : palette.white }]}
              >
                <AppText>{languageNames[code]}</AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setPicking(true)} style={[styles.language, { borderColor: palette.line, backgroundColor: palette.white }]}>
          <AppText>
            {t('welcome.language')} {languageNames[locale]}
          </AppText>
          <AppText style={{ color: palette.primary }}>{t('welcome.change')}</AppText>
        </Pressable>
      )}
      <View style={styles.spacer} />
      <Pressable accessibilityRole="button" onPress={() => void enter()} style={({ pressed }) => [styles.primary, pressed && styles.pressed, { backgroundColor: palette.primary }]}>
        <AppText style={{ color: palette.onPrimary }}>{t('nearby.useLocation')}</AppText>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => void enter()} style={({ pressed }) => [styles.secondary, pressed && styles.pressed, { borderColor: palette.line }]}>
        <AppText>{t('nearby.focusSearch')}</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24 },
  art: { alignSelf: 'center', width: 180, height: 180, marginBottom: 28, alignItems: 'center', justifyContent: 'center' },
  pin: { position: 'absolute' },
  title: { textAlign: 'center' },
  body: { textAlign: 'center', marginTop: 12 },
  list: { marginTop: 24, flexGrow: 0 },
  language: {
    minHeight: touchTarget,
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  spacer: { flex: 1 },
  primary: { minHeight: touchTarget, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.98 }] },
  secondary: { minHeight: touchTarget, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
});
