import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirmSuggestion, listSuggestions, suggestTime } from '@/src/api/generated/suggestions/suggestions';
import { promptSignIn } from '@/src/auth/sign-in-sheet';
import { track } from '@/src/shared/analytics';
import { deviceId } from '@/src/nearby/device-id';
import { fonts, touchTarget } from '@/src/shared/theme/tokens';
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

export function SuggestCorrection({ masjidId, lat, lng, signedIn }: Props) {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [prayer, setPrayer] = useState<(typeof PRAYERS)[number]>('fajr');
  const [jamaatTime, setJamaatTime] = useState('05:40');
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [busy, setBusy] = useState(false);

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
              <TextInput
                accessibilityLabel={t('report.time')}
                value={jamaatTime}
                onChangeText={setJamaatTime}
                placeholder="05:40"
                placeholderTextColor={palette.muted}
                style={[styles.input, { backgroundColor: palette.white, color: palette.ink, borderColor: palette.line }]}
              />
              <Pressable accessibilityRole="button" onPress={() => setStep(2)} style={[styles.primary, { backgroundColor: palette.primary }]}>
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
          {step === 3 ? <AppText accessibilityLiveRegion="polite">{notice}</AppText> : null}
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
          <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.primary}>
            <AppText>{t('auth.notNow')}</AppText>
          </Pressable>
        </View>
      </Modal>
    </>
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
  open: { minHeight: touchTarget, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.98 }] },
  backdrop: { flex: 1, backgroundColor: 'rgba(18, 38, 31, 0.35)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  stack: { gap: 8 },
  choice: { minHeight: touchTarget, borderRadius: 12, borderWidth: 1, justifyContent: 'center', paddingHorizontal: 14 },
  primary: { minHeight: touchTarget, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: touchTarget, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontFamily: fonts.jakarta, fontSize: 16 },
});
