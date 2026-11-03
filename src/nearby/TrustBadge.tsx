import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { haptic } from '@/src/shared/haptics';
import { duration, spring } from '@/src/shared/theme/motion';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { TrustIcon } from '@/src/shared/ui/TrustIcon';

const verified = new Set(['community_verified', 'masjid_verified']);

export function TrustBadge({ level, celebrate = false }: { level: string; celebrate?: boolean }) {
  const { t } = useTranslation();
  const palette = useColors();
  const reduced = useReducedMotion();
  const strong = verified.has(level);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const seen = useRef(false);
  useEffect(() => {
    if (!celebrate || !strong || seen.current) return;
    seen.current = true;
    scale.value = reduced ? 1 : 0.9;
    opacity.value = reduced ? 1 : 0;
    scale.value = withSpring(1, spring.default);
    opacity.value = withTiming(1, { duration: reduced ? 0 : duration.fast });
    haptic('success');
  }, [celebrate, opacity, reduced, scale, strong]);
  const motion = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={motion}>
      <View style={[styles.badge, { backgroundColor: strong ? palette.verifiedBg : palette.alertBg }]}>
        <TrustIcon verified={strong} />
        <AppText style={{ color: strong ? palette.verifiedText : palette.alertText }}>
          {t(`trust.${level}`, { defaultValue: level })}
        </AppText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4 },
});
