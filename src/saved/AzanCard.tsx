import { useEffect } from 'react';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import type { BookmarkDto } from '@/src/api/generated/model';
import { haptic } from '@/src/shared/haptics';
import { spring } from '@/src/shared/theme/motion';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';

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
    <View style={[styles.card, { backgroundColor: palette.white, borderColor: palette.line }]}>
      <AppText variant="title">{name}</AppText>
      {nextLine ? <AppText numeric style={{ color: palette.muted }}>{nextLine}</AppText> : null}
      <View style={styles.row}>
        <AppText>{t('saved.azan')}</AppText>
        <SpringSwitch label={t('saved.azan')} value={bookmark.azanEnabled} onChange={(azanEnabled) => onChange({ ...bookmark, azanEnabled })} />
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
        <SpringSwitch label={t('saved.walk')} value={bookmark.includeWalk} onChange={(includeWalk) => onChange({ ...bookmark, includeWalk })} />
      </View>
    </View>
  );
}

function SpringSwitch({ value, onChange, label }: { value: boolean; onChange: (next: boolean) => void; label: string }) {
  const palette = useColors();
  const reduced = useReducedMotion();
  const progress = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    progress.value = reduced ? (value ? 1 : 0) : withSpring(value ? 1 : 0, spring.default);
  }, [progress, reduced, value]);
  const direction = I18nManager.isRTL ? -1 : 1;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: progress.value * 20 * direction }] }));
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [palette.muted, palette.primary]),
  }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        haptic('light');
        onChange(!value);
      }}
      style={styles.hit}
    >
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.thumb, { backgroundColor: palette.white }, thumb]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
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
  hit: { minWidth: touchTarget, minHeight: touchTarget, justifyContent: 'center' },
  track: { width: 52, height: 32, borderRadius: 16, justifyContent: 'center', paddingHorizontal: 4 },
  thumb: { width: 24, height: 24, borderRadius: 12 },
});
