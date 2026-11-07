import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { BookmarkDto } from '@/src/api/generated/model';
import { haptic } from '@/src/shared/haptics';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { Card } from '@/src/shared/ui/Card';
import { Switch } from '@/src/shared/ui/Switch';

const REMINDERS = [10, 15, 30];
const SOUNDS = ['default', 'tone', 'soft'] as const;

type Props = {
  bookmark: BookmarkDto;
  name: string;
  nextLine?: string | null;
  onChange: (next: BookmarkDto) => void;
};

export function AzanCard({ bookmark, name, nextLine, onChange }: Props) {
  const { t } = useTranslation();
  const palette = useColors();
  function toggleReminder(minutes: number) {
    const has = bookmark.reminderMinutes.includes(minutes);
    const reminderMinutes = has
      ? bookmark.reminderMinutes.filter((value) => value !== minutes)
      : [...bookmark.reminderMinutes, minutes].sort((a, b) => a - b);
    haptic('light');
    onChange({ ...bookmark, reminderMinutes });
  }
  return (
    <Card className="gap-2">
      <AppText variant="title">{name}</AppText>
      {nextLine ? <AppText numeric style={{ color: palette.muted }}>{nextLine}</AppText> : null}
      <View style={styles.row}>
        <AppText>{t('saved.azan')}</AppText>
        <Switch label={t('saved.azan')} value={bookmark.azanEnabled} onChange={(azanEnabled) => onChange({ ...bookmark, azanEnabled })} />
      </View>
      <AppText style={{ color: palette.muted }}>{t('saved.reminders')}</AppText>
      <View style={styles.row}>
        {REMINDERS.map((minutes) => {
          const selected = bookmark.reminderMinutes.includes(minutes);
          return (
            <Pressable
              key={minutes}
              accessibilityRole="button"
              accessibilityLabel={`${minutes}`}
              accessibilityState={{ selected }}
              onPress={() => toggleReminder(minutes)}
              style={[styles.chip, { backgroundColor: selected ? palette.primary : palette.sand, borderColor: palette.line }]}
            >
              <AppText numeric style={{ color: selected ? palette.onPrimary : palette.ink }}>{minutes}</AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText style={{ color: palette.muted }}>{t('saved.sound')}</AppText>
      <View style={styles.row}>
        {SOUNDS.map((soundId) => {
          const selected = bookmark.soundId === soundId;
          return (
            <Pressable
              key={soundId}
              accessibilityRole="button"
              accessibilityLabel={t(`saved.sounds.${soundId}`)}
              accessibilityState={{ selected }}
              onPress={() => {
                haptic('light');
                onChange({ ...bookmark, soundId });
              }}
              style={[styles.chip, { backgroundColor: selected ? palette.primary : palette.sand, borderColor: palette.line }]}
            >
              <AppText style={{ color: selected ? palette.onPrimary : palette.ink }}>{t(`saved.sounds.${soundId}`)}</AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.row}>
        <AppText>{t('saved.walk')}</AppText>
        <Switch label={t('saved.walk')} value={bookmark.includeWalk} onChange={(includeWalk) => onChange({ ...bookmark, includeWalk })} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: touchTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  chip: {
    minWidth: touchTarget,
    minHeight: touchTarget,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  });
