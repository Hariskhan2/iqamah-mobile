import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { duration } from '@/src/shared/theme/motion';
import { AppText } from '@/src/shared/ui/AppText';

export function BusyLabel({ busy, color, children }: { busy: boolean; color: string; children: string }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(busy ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(busy ? 1 : 0, { duration: reduced ? 0 : duration.fast });
  }, [busy, progress, reduced]);
  const label = useAnimatedStyle(() => ({ opacity: 1 - progress.value, transform: [{ scale: 1 - progress.value * 0.15 }] }));
  const spin = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ scale: 0.85 + progress.value * 0.15 }] }));
  return (
    <View style={styles.busy}>
      <Animated.View style={label}>
        <AppText style={{ color }}>{children}</AppText>
      </Animated.View>
      <Animated.View style={[styles.spinner, spin]}>
        <ActivityIndicator color={color} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  busy: { minHeight: 24, alignItems: 'center', justifyContent: 'center' },
  spinner: { position: 'absolute' },
});
