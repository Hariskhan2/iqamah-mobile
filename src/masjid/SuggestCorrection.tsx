import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { isValid, parse } from 'date-fns';
import { z } from 'zod';
import { I18nManager, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirmSuggestion, listSuggestions, suggestTime } from '@/src/api/generated/suggestions/suggestions';
import { promptSignIn } from '@/src/auth/sign-in-sheet';
import { track } from '@/src/shared/analytics';
import { deviceId } from '@/src/nearby/device-id';
import { buttonLayout, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { duration, easing, tabBar } from '@/src/shared/theme/motion';
import { haptic } from '@/src/shared/haptics';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { setTabBarHidden } from '@/src/shared/ui/tabBarVisibility';

type Pending = { id: string; prayer: string; jamaatTime: string };

type Props = {
  masjidId: string;
  lat: number;
  lng: number;
  signedIn: boolean;
};

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

const jamaatTimeSchema = z.string().refine((value) => isValid(parse(value, 'HH:mm', new Date())));

export function SuggestCorrection({ masjidId, lat, lng, signedIn }: Props) {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [prayer, setPrayer] = useState<(typeof PRAYERS)[number]>('fajr');
  const form = useForm({ defaultValues: { time: '05:40' } });
  const jamaatTime = form.watch('time');
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [busy, setBusy] = useState(false);
  const reduced = useReducedMotion();
  const seen = useRef(step);
  const slide = useSharedValue(0);
  const fill = useSharedValue((step + 1) / 3);
  const bar = useSharedValue(1);
  useEffect(() => {
    const delta = step - seen.current;
    seen.current = step;
    const amount = (I18nManager.isRTL ? -1 : 1) * Math.sign(delta) * tabBar.travel * 2;
    slide.value = reduced || delta === 0 ? 0 : amount;
    slide.value = withTiming(0, { duration: reduced ? 0 : duration.base, easing: easing.out });
    fill.value = withTiming(Math.min(1, (step + 1) / 3), { duration: reduced ? 0 : duration.base });
  }, [fill, reduced, slide, step]);
  const direction = I18nManager.isRTL ? -1 : 1;
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value }] }));
  const fillStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: ((fill.value - 1) * bar.value) / 2 * direction },
      { scaleX: Math.max(fill.value, 0.001) },
    ],
  }));

  useEffect(() => {
    setTabBarHidden('report', open);
    return () => setTabBarHidden('report', false);
  }, [open]);

  useEffect(() => {
    if (!signedIn || !open) return;
    void listSuggestions(masjidId).then((result) => setPending(readPending(result)));
  }, [masjidId, open, signedIn]);

  async function submit() {
    if (busy) return;
    if (!signedIn) {
      promptSignIn();
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    setBusy(true);
    setNotice(null);
    try {
      await suggestTime(masjidId, { prayer, jamaatTime, userLat: lat, userLng: lng });
      setStep(3);
      setNotice(t('detail.suggested'));
      void track('report_submit');
    } catch {
      setNotice(t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  async function confirm(id: string) {
    await confirmSuggestion(id, { userLat: lat, userLng: lng, deviceHash: deviceId });
    setPending((current) => current.filter((item) => item.id !== id));
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('report.open')}
        onPress={() => {
          setStep(0);
          setNotice(null);
          setOpen(true);
        }}
        style={({ pressed }) => [styles.open, pressed && styles.pressed, { borderColor: palette.line, backgroundColor: palette.white }]}
      >
        <AppText>{t('report.open')}</AppText>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('auth.notNow')} style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { backgroundColor: palette.sand, paddingBottom: insets.bottom + 16 }]}>
          <AppText variant="title">{t('report.open')}</AppText>
          <View
            style={[styles.track, { backgroundColor: palette.line }]}
            onLayout={(event) => {
              bar.value = event.nativeEvent.layout.width;
            }}
          >
            <Animated.View style={[styles.fill, { backgroundColor: palette.primary }, fillStyle]} />
          </View>
          <Animated.View style={slideStyle}>
          {step === 0 ? (
            <View style={styles.stack}>
              {PRAYERS.map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: item === prayer }}
                  onPress={() => setPrayer(item)}
                  style={[styles.choice, { borderColor: palette.line, backgroundColor: item === prayer ? palette.verifiedBg : palette.white }]}
                >
                  <AppText>{t(`prayers.${item}`)}</AppText>
                </Pressable>
              ))}
              <Pressable accessibilityRole="button" onPress={() => setStep(1)} style={[styles.primary, { backgroundColor: palette.primary }]}>
                <AppText style={{ color: palette.onPrimary }}>{t('report.next')}</AppText>
              </Pressable>
            </View>
          ) : null}
          {step === 1 ? (
            <View style={styles.stack}>
              <Controller
                control={form.control}
                name="time"
                render={({ field }) => (
                  <TextInput
                    accessibilityLabel={t('report.time')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="05:40"
                    placeholderTextColor={palette.muted}
                    style={[styles.input, { backgroundColor: palette.white, color: palette.ink, borderColor: palette.line }]}
                  />
                )}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (!jamaatTimeSchema.safeParse(form.getValues('time')).success) {
                    setNotice(t('report.time'));
                    return;
                  }
                  setNotice(null);
                  setStep(2);
                }}
                style={[styles.primary, { backgroundColor: palette.primary }]}
              >
                <AppText style={{ color: palette.onPrimary }}>{t('report.next')}</AppText>
              </Pressable>
            </View>
          ) : null}
          {step === 2 ? (
            <View style={styles.stack}>
              <AppText numeric>
                {t(`prayers.${prayer}`)} {jamaatTime}
              </AppText>
              <AppText style={{ color: palette.muted }}>{t('report.community')}</AppText>
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => void submit()} style={[styles.primary, { backgroundColor: palette.primary, opacity: busy ? 0.7 : 1 }]}>
                <AppText style={{ color: palette.onPrimary }}>{t('detail.suggest')}</AppText>
              </Pressable>
            </View>
          ) : null}
          {step === 3 ? (
            <View style={styles.stack}>
              <CheckDraw color={palette.primary} />
              <AppText accessibilityLiveRegion="polite">{notice}</AppText>
            </View>
          ) : null}
          {notice && step !== 3 ? <AppText style={{ color: palette.alertText }}>{notice}</AppText> : null}
          {signedIn
            ? pending.map((item) => (
                <Pressable key={item.id} accessibilityRole="button" onPress={() => void confirm(item.id)} style={[styles.choice, { borderColor: palette.line, backgroundColor: palette.white }]}>
                  <AppText numeric>
                    {t('detail.confirm')} {t(`prayers.${item.prayer}`, { defaultValue: item.prayer })} {item.jamaatTime}
                  </AppText>
                </Pressable>
              ))
            : null}
          </Animated.View>
          <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.primary}>
            <AppText>{t('auth.notNow')}</AppText>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

function CheckDraw({ color }: { color: string }) {
  const reduced = useReducedMotion();
  const offset = useSharedValue(reduced ? 0 : 24);
  useEffect(() => {
    offset.value = reduced ? 0 : withTiming(0, { duration: duration.base, easing: easing.out });
    haptic('success');
  }, [offset, reduced]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));
  return (
    <Svg width={48} height={48} viewBox="0 0 24 24">
      <AnimatedPath
        d="M5 12.5 9.2 17 19 7"
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="24 24"
        animatedProps={props}
      />
    </Svg>
  );
}

function readPending(value: unknown): Pending[] {
  const rows = Array.isArray(value) ? value : (value as { data?: unknown[] })?.data;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    const item = row as { id?: string; prayer?: string; jamaatTime?: string };
    if (!item.id || !item.prayer || !item.jamaatTime) return [];
    return [{ id: item.id, prayer: item.prayer, jamaatTime: item.jamaatTime }];
  });
}

const styles = StyleSheet.create({
  open: { minHeight: buttonLayout.minHeight, paddingVertical: buttonLayout.paddingVertical, paddingHorizontal: buttonLayout.paddingHorizontal, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.98 }] },
  backdrop: { flex: 1, backgroundColor: 'rgba(18, 38, 31, 0.35)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  stack: { gap: 8 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, width: '100%' },
  choice: { minHeight: buttonLayout.minHeight, paddingVertical: buttonLayout.paddingVertical, borderRadius: 16, borderWidth: 1, justifyContent: 'center', paddingHorizontal: buttonLayout.paddingHorizontal },
  primary: { minHeight: buttonLayout.minHeight, paddingVertical: buttonLayout.paddingVertical, paddingHorizontal: buttonLayout.paddingHorizontal, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: touchTarget, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontFamily: fonts.jakarta, fontSize: 16 },
});
