import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { confirmSuggestion, listSuggestions, suggestTime } from '@/src/api/generated/suggestions/suggestions';
import { deviceId } from '@/src/nearby/device-id';
import { colors, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

type Pending = { id: string; prayer: string; jamaatTime: string };

type Props = {
  masjidId: string;
  lat: number;
  lng: number;
  signedIn: boolean;
};

export function SuggestCorrection({ masjidId, lat, lng, signedIn }: Props) {
  const { t } = useTranslation();
  const [prayer, setPrayer] = useState('fajr');
  const [jamaatTime, setJamaatTime] = useState('05:40');
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    void listSuggestions(masjidId).then((result) => setPending(readPending(result)));
  }, [masjidId, signedIn]);

  if (!signedIn || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  async function submit() {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await suggestTime(masjidId, { prayer, jamaatTime, userLat: lat, userLng: lng });
      setNotice(t('detail.suggested'));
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
    <View style={styles.box}>
      <AppText>{t('detail.suggest')}</AppText>
      <TextInput value={prayer} onChangeText={setPrayer} style={styles.input} accessibilityLabel={t('detail.suggest')} />
      <TextInput value={jamaatTime} onChangeText={setJamaatTime} style={styles.input} />
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => void submit()} style={styles.button}>
        <AppText style={styles.buttonLabel}>{t('detail.suggest')}</AppText>
      </Pressable>
      {pending.map((item) => (
        <Pressable key={item.id} accessibilityRole="button" onPress={() => void confirm(item.id)} style={styles.secondary}>
          <AppText numeric>
            {t('detail.confirm')} {item.prayer} {item.jamaatTime}
          </AppText>
        </Pressable>
      ))}
      {notice ? <AppText>{notice}</AppText> : null}
    </View>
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
  box: { gap: 8 },
  input: {
    minHeight: touchTarget,
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    color: colors.ink,
    fontFamily: fonts.jakarta,
    fontSize: 16,
  },
  button: {
    minHeight: touchTarget,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { color: colors.white },
  secondary: {
    minHeight: touchTarget,
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
});
