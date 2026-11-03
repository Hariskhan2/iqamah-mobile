import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import type { NearbyMasjidDto } from '@/src/api/generated/model';
import { clockInZone, deviceTimeZone } from '@/src/modes/local-time';
import { formatClock, formatDistance } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { duration } from '@/src/shared/theme/motion';
import { colors, touchTarget } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';
import { TrustBadge } from './TrustBadge';

type Props = {
  masjid: NearbyMasjidDto;
  selected: boolean;
  onPress: () => void;
};

export function MasjidCard({ masjid, selected, onPress }: Props) {
  const { t } = useTranslation();
  const unit = usePrefsStore((state) => state.unit);
  const clock = usePrefsStore((state) => state.clock);
  const trust = masjid.nextJamaat?.trustLevel ?? 'approximate';
  const zone = masjid.nextJamaat?.timezone;
  const deviceZone = deviceTimeZone();
  const jamaat = masjid.nextJamaat?.jamaatTime;
  const shown = jamaat && zone && zone !== deviceZone ? clockInZone(jamaat, zone, deviceZone) : jamaat;
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={pressed}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={masjid.name}
      accessibilityState={{ selected }}
      onPressIn={() => {
        if (!reduced) scale.value = withTiming(0.98, { duration: duration.instant });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: duration.instant });
      }}
      onPress={() => {
        onPress();
        router.push({
          pathname: '/masjid/[id]',
          params: { id: masjid.id, lat: String(masjid.lat), lng: String(masjid.lng) },
        });
      }}
      style={[styles.card, selected && styles.selected]}
    >
      <AppText variant="title">{masjid.name}</AppText>
      <View style={styles.row}>
        <AppText numeric style={styles.muted}>
          {formatDistance(masjid.distanceM, unit)} · {t('card.walk', { count: masjid.walkMinutes })}
        </AppText>
      </View>
      {masjid.nextJamaat ? (
        <AppText numeric>
          {t('card.next')} {masjid.nextJamaat.prayer}{' '}
          {shown ? formatClock(shown, clock) : ''}
        </AppText>
      ) : null}
      <TrustBadge level={trust} />
    </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touchTarget,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    gap: 6,
  },
  selected: { borderWidth: 2, borderColor: colors.amber },
  row: { flexDirection: 'row' },
  muted: { color: colors.muted },
});
