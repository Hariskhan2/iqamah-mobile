import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { publishTime, requestClaim, requestImam, updateFacilities, uploadSchedule } from '@/src/api/generated/imam/imam';
import { haptic } from '@/src/shared/haptics';
import { buttonLayout, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';

type Props = { masjidId: string; signedIn: boolean };

export function ImamTools({ masjidId, signedIn }: Props) {
  const { t } = useTranslation();
  const palette = useColors();
  const [evidence, setEvidence] = useState('');
  const [prayer, setPrayer] = useState('fajr');
  const [jamaatTime, setJamaatTime] = useState('05:35');
  const [wudu, setWudu] = useState(false);
  const [women, setWomen] = useState(false);
  const [parking, setParking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!signedIn) return null;

  async function run(action: () => Promise<unknown>, message: string) {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await action();
      haptic('success');
      setNotice(message);
    } catch {
      haptic('warning');
      setNotice(t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.box}>
      <TextInput
        value={evidence}
        onChangeText={setEvidence}
        placeholder={t('detail.evidence')}
        placeholderTextColor={palette.muted}
        style={[styles.input, { backgroundColor: palette.white, color: palette.ink }]}
        accessibilityLabel={t('detail.evidence')}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={() => void run(() => requestClaim(masjidId, { evidence }), t('detail.claimed'))}
        style={[styles.button, { backgroundColor: palette.primary }]}
      >
        <AppText style={{ color: palette.onPrimary }}>{t('detail.claim')}</AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={() => void run(() => requestImam(masjidId), t('detail.requested'))}
        style={[styles.secondary, { backgroundColor: palette.white, borderColor: palette.line, borderWidth: 1 }]}
      >
        <AppText>{t('detail.imam')}</AppText>
      </Pressable>
      <TextInput value={prayer} onChangeText={setPrayer} style={[styles.input, { backgroundColor: palette.white, color: palette.ink }]} accessibilityLabel={t('detail.publish')} />
      <TextInput value={jamaatTime} onChangeText={setJamaatTime} style={[styles.input, { backgroundColor: palette.white, color: palette.ink }]} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={() => void run(() => publishTime(masjidId, { prayer, jamaatTime }), t('detail.published'))}
        style={[styles.button, { backgroundColor: palette.primary }]}
      >
        <AppText style={{ color: palette.onPrimary }}>{t('detail.publish')}</AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={() =>
          void run(() => uploadSchedule(masjidId, { rows: [{ prayer, jamaatTime }] }), t('detail.uploaded'))
        }
        style={[styles.secondary, { backgroundColor: palette.white, borderColor: palette.line, borderWidth: 1 }]}
      >
        <AppText>{t('detail.schedule')}</AppText>
      </Pressable>
      <AppText>{t('detail.facilities')}</AppText>
      <Toggle label={t('detail.wudu')} value={wudu} onChange={setWudu} />
      <Toggle label={t('detail.women')} value={women} onChange={setWomen} />
      <Toggle label={t('detail.parking')} value={parking} onChange={setParking} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={() => void run(() => updateFacilities(masjidId, { wudu, women, parking }), t('detail.saveFacilities'))}
        style={[styles.secondary, { backgroundColor: palette.white, borderColor: palette.line, borderWidth: 1 }]}
      >
        <AppText>{t('detail.saveFacilities')}</AppText>
      </Pressable>
      {notice ? <AppText accessibilityLiveRegion="polite">{notice}</AppText> : null}
    </View>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (next: boolean) => void }) {
  const palette = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        haptic('light');
        onChange(!value);
      }}
      style={[styles.secondary, { backgroundColor: palette.white, borderColor: palette.line, borderWidth: 1 }]}
    >
      <AppText>
        {label} {value ? '✓' : ''}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  input: {
    minHeight: touchTarget,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontFamily: fonts.jakarta,
    fontSize: 16,
  },
  button: {
    minHeight: buttonLayout.minHeight,
    paddingVertical: buttonLayout.paddingVertical,
    paddingHorizontal: buttonLayout.paddingHorizontal,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: {
    minHeight: buttonLayout.minHeight,
    paddingVertical: buttonLayout.paddingVertical,
    paddingHorizontal: buttonLayout.paddingHorizontal,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
});
