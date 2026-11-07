import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import type { NearbyMasjidDto } from '@/src/api/generated/model';
import { clockInZone, deviceTimeZone, minutesUntil } from '@/src/modes/local-time';
import { formatClock, formatDistance } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { duration, tabBar } from '@/src/shared/theme/motion';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { Card } from '@/src/shared/ui/Card';
import { TrustBadge } from './TrustBadge';

type Props = {
  masjid: NearbyMasjidDto;
  selected: boolean;
  onPress: () => void;
  enterIndex?: number;
};

export function MasjidCard({ masjid, selected, onPress, enterIndex }: Props) {
  const { t } = useTranslation();
  const unit = usePrefsStore((state) => state.unit);
  const clock = usePrefsStore((state) => state.clock);
  const trust = masjid.nextJamaat?.trustLevel ?? 'approximate';
  const zone = masjid.nextJamaat?.timezone;
  const deviceZone = deviceTimeZone();
  const jamaat = masjid.nextJamaat?.jamaatTime;
  const shown = jamaat && zone && zone !== deviceZone ? clockInZone(jamaat, zone, deviceZone) : jamaat;
  const minutes = jamaat && zone ? minutesUntil(jamaat, zone) : null;
  const prayer = masjid.nextJamaat?.prayer;
  const reduced = useReducedMotion();
  const palette = useColors();
  const scale = useSharedValue(1);
  const tint = useSharedValue(0);
  const reveal = useSharedValue(enterIndex === undefined || reduced ? 1 : 0);
  const played = useRef(false);
  useEffect(() => {
    if (played.current || enterIndex === undefined || reduced) return;
    played.current = true;
    const delay = Math.min(enterIndex, 6) * duration.stagger;
    reveal.value = withDelay(delay, withTiming(1, { duration: duration.fast }));
  }, [enterIndex, reduced, reveal]);
  const pressed = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ scale: scale.value }, { translateY: (1 - reveal.value) * tabBar.travel }],
  }));
  const wash = useAnimatedStyle(() => ({ opacity: tint.value }));
  return (
    <Animated.View style={[styles.card, pressed]}>
    <Card className="p-0" style={{ borderColor: selected ? palette.amber : palette.line }}>
    <Animated.View pointerEvents="none" style={[styles.wash, { backgroundColor: palette.alertBg }, wash]} />
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={masjid.name}
      accessibilityState={{ selected }}
      onPressIn={() => {
        if (!reduced) {
          scale.value = withTiming(tabBar.cardPress, { duration: duration.instant });
          tint.value = withTiming(0.45, { duration: duration.instant });
        }
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: duration.instant });
        tint.value = withTiming(0, { duration: duration.instant });
      }}
      onPress={() => {
        onPress();
        router.push({
          pathname: '/masjid/[id]',
          params: {
            id: masjid.id,
            lat: String(masjid.lat),
            lng: String(masjid.lng),
            name: masjid.name,
            prayer: masjid.nextJamaat?.prayer ?? '',
            jamaat: shown ?? '',
            trust: trust,
            distance: String(masjid.distanceM),
            walk: String(masjid.walkMinutes),
          },
        });
      }}
      style={styles.press}
    >
      <AppText variant="title">{masjid.name}</AppText>
      <View style={styles.row}>
        <AppText numeric style={{ color: palette.muted }}>
          {formatDistance(masjid.distanceM, unit)} · {t('card.walk', { count: masjid.walkMinutes })}
        </AppText>
      </View>
      {masjid.nextJamaat ? (
        <AppText numeric>
          {t('card.next')} {prayer ? t(`prayers.${prayer}`, { defaultValue: prayer }) : ''}{' '}
          {shown ? formatClock(shown, clock) : ''}
          {minutes !== null && minutes >= 0 ? ` · ${t('card.in', { count: minutes })}` : ''}
        </AppText>
      ) : null}
      <TrustBadge level={trust} />
    </Pressable>
    </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touchTarget,
    borderRadius: 16,
    borderWidth: 1,
    marginHorizontal: 16,
    marginBottom: 10,
  },
  press: { padding: 14, gap: 6 },
  wash: { ...StyleSheet.absoluteFill, borderRadius: 16 },
  row: { flexDirection: 'row' },
});
