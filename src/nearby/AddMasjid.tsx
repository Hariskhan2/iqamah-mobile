import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { create } from '@/src/api/generated/masjids/masjids';
import { deviceApproximate } from '@/src/masjid/approximate';
import { deviceId } from '@/src/nearby/device-id';
import { formatClock } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { fonts, touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { Button } from '@/src/shared/ui/Button';

const nameSchema = z.string().trim().min(2);

type Props = {
  lat: number;
  lng: number;
};

export function AddMasjid({ lat, lng }: Props) {
  const { t } = useTranslation();
  const palette = useColors();
  const clock = usePrefsStore((state) => state.clock);
  const queryClient = useQueryClient();
  const form = useForm({ defaultValues: { name: '' } });
  const [notice, setNotice] = useState<string | null>(null);
  const preview = deviceApproximate({
    lat,
    lng,
    iso2: 'PK',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  }).find((row) => row.prayer === 'fajr');

  async function submit() {
    const parsed = nameSchema.safeParse(form.getValues('name'));
    if (!parsed.success) {
      setNotice(t('nearby.name'));
      return;
    }
    setNotice(null);
    await create(
      { name: parsed.data, lat, lng, userLat: lat, userLng: lng, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' },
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
      <Controller
        control={form.control}
        name="name"
        render={({ field }) => (
          <TextInput
            accessibilityLabel={t('nearby.name')}
            placeholder={t('nearby.name')}
            placeholderTextColor={palette.muted}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            style={[styles.input, { backgroundColor: palette.white, color: palette.ink }]}
          />
        )}
      />
      <Button label={t('nearby.add')} onPress={() => void submit()} />
      {notice ? <AppText>{notice}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 16, gap: 8 },
  input: {
    minHeight: touchTarget,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontFamily: fonts.jakarta,
  },
  button: {
    minHeight: touchTarget,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
