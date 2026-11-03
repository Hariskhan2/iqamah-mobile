import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { duration, easing, tabBar } from '@/src/shared/theme/motion';
import { colors, fonts } from '@/src/shared/theme/tokens';

type ToastState = {
  message: string | null;
  show: (message: string) => void;
  hide: () => void;
};

export const useToast = create<ToastState>((set) => ({
  message: null,
  show: (message) => set({ message }),
  hide: () => set({ message: null }),
}));

export function Toast() {
  const message = useToast((state) => state.message);
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!message) {
      progress.value = withTiming(0, { duration: reduced ? 0 : duration.base, easing: easing.in }, (finished) => {
        if (finished) runOnJS(setShown)(null);
      });
      return;
    }
    setShown(message);
    progress.value = reduced ? 1 : withTiming(1, { duration: duration.base, easing: easing.out });
    const timer = setTimeout(() => useToast.getState().hide(), 3000);
    return () => clearTimeout(timer);
  }, [message, progress, reduced]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * tabBar.travel }],
  }));
  if (!shown) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.toast, style, { bottom: insets.bottom + tabBar.margin }]}>
      <Animated.Text style={styles.text}>{shown}</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    start: tabBar.margin,
    end: tabBar.margin,
    borderRadius: 16,
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  text: { color: colors.white, fontFamily: fonts.jakartaMedium, fontSize: 15, lineHeight: 22 },
});
