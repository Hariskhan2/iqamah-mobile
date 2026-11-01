import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { create } from '@/src/api/generated/masjids/masjids';
import { deviceApproximate } from '@/src/masjid/approximate';
import { deviceId } from '@/src/nearby/device-id';
import { formatClock } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { colors, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

type Props = {
  lat: number;
  lng: number;
};

export function AddMasjid({ lat, lng }: Props) {
  const { t } = useTranslation();
  const clock = usePrefsStore((state) => state.clock);
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const preview = deviceApproximate({
    lat,
    lng,
    iso2: 'PK',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  }).find((row) => row.prayer === 'fajr');

  async function submit() {
    setNotice(null);
    await create(
      { name, lat, lng, userLat: lat, userLng: lng, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' },
      { headers: { 'x-device-id': deviceId } },
    );
    setNotice(t('nearby.added'));
    await queryClient.invalidateQueries();
  }

  return (
    <View style={styles.box}>
      <AppText>{t('nearby.yourLocation')}</AppText>
      {preview ? (
        <AppText numeric>
          {formatClock(preview.azanTime, clock)} · {t('detail.approximate')}
        </AppText>
      ) : null}
      <TextInput
        accessibilityLabel={t('nearby.name')}
        placeholder={t('nearby.name')}
        placeholderTextColor={colors.muted}
        value={name}
        onChangeText={setName}
        style={styles.input}
      />
      <Pressable accessibilityRole="button" onPress={() => void submit()} style={styles.button}>
        <AppText style={styles.buttonLabel}>{t('nearby.add')}</AppText>
      </Pressable>
      {notice ? <AppText>{notice}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 16, gap: 8 },
  input: {
    minHeight: touchTarget,
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    color: colors.ink,
    fontFamily: fonts.jakarta,
  },
  button: {
    minHeight: touchTarget,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { color: colors.white },
});
