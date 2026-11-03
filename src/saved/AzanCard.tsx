import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { BookmarkDto } from '@/src/api/generated/model';
import { colors, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

const REMINDERS = [10, 15, 30];
const SOUNDS = ['default', 'tone', 'soft'];

type Props = {
  bookmark: BookmarkDto;
  onChange: (next: BookmarkDto) => void;
};

export function AzanCard({ bookmark, onChange }: Props) {
  const { t } = useTranslation();
  function toggleReminder(minutes: number) {
    const has = bookmark.reminderMinutes.includes(minutes);
    const reminderMinutes = has
      ? bookmark.reminderMinutes.filter((value) => value !== minutes)
      : [...bookmark.reminderMinutes, minutes].sort((a, b) => a - b);
    onChange({ ...bookmark, reminderMinutes });
  }
  return (
    <View style={styles.card}>
      <AppText numeric>{bookmark.masjidId}</AppText>
      <View style={styles.row}>
        <AppText>{t('saved.azan')}</AppText>
        <Switch
          accessibilityLabel={t('saved.azan')}
          value={bookmark.azanEnabled}
          onValueChange={(azanEnabled) => onChange({ ...bookmark, azanEnabled })}
          trackColor={{ true: colors.primary, false: colors.muted }}
        />
      </View>
      <AppText style={styles.label}>{t('saved.reminders')}</AppText>
      <View style={styles.row}>
        {REMINDERS.map((minutes) => {
          const selected = bookmark.reminderMinutes.includes(minutes);
          return (
            <Pressable
              key={minutes}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => toggleReminder(minutes)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <AppText numeric style={{ color: selected ? colors.white : colors.ink }}>
                {minutes}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText style={styles.label}>{t('saved.sound')}</AppText>
      <View style={styles.row}>
        {SOUNDS.map((soundId) => {
          const selected = bookmark.soundId === soundId;
          return (
            <Pressable
              key={soundId}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange({ ...bookmark, soundId })}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <AppText style={{ color: selected ? colors.white : colors.ink }}>{t(`saved.sounds.${soundId}`)}</AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.row}>
        <AppText>{t('saved.walk')}</AppText>
        <Switch
          accessibilityLabel={t('saved.walk')}
          value={bookmark.includeWalk}
          onValueChange={(includeWalk) => onChange({ ...bookmark, includeWalk })}
          trackColor={{ true: colors.primary, false: colors.muted }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: 16, padding: 14, gap: 8 },
  row: { minHeight: touchTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { color: colors.muted },
  chip: {
    minWidth: touchTarget,
    minHeight: touchTarget,
    borderRadius: 12,
    backgroundColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  chipSelected: { backgroundColor: colors.primary },
});
