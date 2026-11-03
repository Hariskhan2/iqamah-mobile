import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { duration, easing, tabBar } from '@/src/shared/theme/motion';
import { colors, fonts } from '@/src/shared/theme/tokens';

type ToastOptions = {
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
};

type ToastState = {
  message: string | null;
  actionLabel: string | null;
  onAction: (() => void) | null;
  duration: number;
  show: (message: string, options?: ToastOptions) => void;
  hide: () => void;
};

export const useToast = create<ToastState>((set) => ({
  message: null,
  actionLabel: null,
  onAction: null,
  duration: 3000,
  show: (message, options) =>
    set({
      message,
      actionLabel: options?.actionLabel ?? null,
      onAction: options?.onAction ?? null,
      duration: options?.duration ?? 3000,
    }),
  hide: () => set({ message: null, actionLabel: null, onAction: null }),
}));

export function Toast() {
  const message = useToast((state) => state.message);
  const actionLabel = useToast((state) => state.actionLabel);
  const hold = useToast((state) => state.duration);
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  const [shown, setShown] = useState<string | null>(null);
  const [action, setAction] = useState<string | null>(null);
  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .onUpdate((event) => {
      drag.value = event.translationX;
    })
    .onEnd((event) => {
      if (Math.abs(event.translationX) > 48) runOnJS(useToast.getState().hide)();
      else drag.value = withTiming(0, { duration: duration.fast });
    });
  useEffect(() => {
    if (!message) {
      progress.value = withTiming(0, { duration: reduced ? 0 : duration.base, easing: easing.in }, (finished) => {
        if (finished) runOnJS(setShown)(null);
      });
      return;
    }
    setShown(message);
    setAction(actionLabel);
    drag.value = 0;
    progress.value = reduced ? 1 : withTiming(1, { duration: duration.base, easing: easing.out });
    const timer = setTimeout(() => useToast.getState().hide(), hold);
    return () => clearTimeout(timer);
  }, [actionLabel, drag, hold, message, progress, reduced]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * tabBar.travel }, { translateX: drag.value }],
  }));
  if (!shown) return null;
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.toast, style, { bottom: insets.bottom + tabBar.margin }]}>
        <Animated.Text style={styles.text}>{shown}</Animated.Text>
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action}
            onPress={() => {
              useToast.getState().onAction?.();
              useToast.getState().hide();
            }}
            style={styles.action}
          >
            <Animated.Text style={styles.actionText}>{action}</Animated.Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </GestureDetector>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  text: { color: colors.white, fontFamily: fonts.jakartaMedium, fontSize: 15, lineHeight: 22, flex: 1 },
  action: { minHeight: 44, justifyContent: 'center' },
  actionText: { color: colors.white, fontFamily: fonts.jakartaMedium, fontSize: 15, lineHeight: 22 },
});
