/**
 * Adding a fifth tab: add one Tabs.Screen in app/(tabs)/_layout.tsx and one
 * entry in TAB_ICONS. onLayout measures the new slot, and the pill follows
 * state.index. Do not hardcode the tab count.
 */
import { BlurView } from 'expo-blur';
import { useEffect, useRef, useState } from 'react';
import { I18nManager, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';
import { haptic } from '@/src/shared/haptics';
import { duration, easing, spring, tabBar } from '@/src/shared/theme/motion';
import { colors, fonts, touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { TabIcon } from '@/src/shared/ui/TabIcon';
import { emitTabReselect } from '@/src/shared/ui/tabReselect';
import { setTabBarHidden, useTabBarHidden } from '@/src/shared/ui/tabBarVisibility';

let introduced = false;

const TAB_ICONS = {
  index: 'pin',
  saved: 'bookmark',
  qibla: 'compass',
  settings: 'sliders',
} as const;

export function TabBar({ state, descriptors, emitter, navigateToTab, savedCount = 0 }: BottomTabBarProps & { savedCount?: number }) {
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const hidden = useTabBarHidden((state) => state.hidden);
  const appeared = useSharedValue(introduced ? 1 : 0);
  const away = useSharedValue(0);
  const centers = useRef<number[]>([]);
  const pillX = useSharedValue(0);
  const stretch = useSharedValue(1);
  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }, { scaleX: stretch.value }],
  }));

  function movePill(index: number, animate: boolean) {
    const center = centers.current[index];
    if (center === undefined) return;
    const target = center - tabBar.pillWidth / 2;
    pillX.value = !animate || reduced ? target : withSpring(target, spring.default);
    if (animate && !reduced) {
      stretch.value = withSequence(withTiming(tabBar.stretch, { duration: duration.fast }), withSpring(1, spring.default));
    }
  }

  useEffect(() => {
    movePill(state.index, true);
  }, [state.index]);

  useEffect(() => {
    if (introduced) return;
    introduced = true;
    appeared.value = reduced ? 1 : withTiming(1, { duration: duration.base, easing: easing.out });
  }, [appeared, reduced]);

  useEffect(() => {
    away.value = withTiming(hidden ? 1 : 0, { duration: reduced ? 0 : duration.base, easing: easing.out });
  }, [away, hidden, reduced]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => setTabBarHidden('keyboard', true));
    const hide = Keyboard.addListener(hideEvent, () => setTabBarHidden('keyboard', false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const barMotion = useAnimatedStyle(() => ({
    opacity: appeared.value * (1 - away.value),
    transform: [{ translateY: (1 - appeared.value) * tabBar.travel + away.value * (tabBar.height + tabBar.margin) }],
  }));

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'auto'}
      style={[
        styles.bar,
        barMotion,
        {
          backgroundColor: 'transparent',
          bottom: insets.bottom + tabBar.margin,
          shadowColor: palette.ink,
          direction: I18nManager.isRTL ? 'rtl' : 'ltr',
        },
      ]}
    >
      <View pointerEvents="none" style={styles.blurClip}>
        <BlurView intensity={48} tint={palette.sand === colors.sand ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.white, opacity: 0.72 }]} />
      </View>
      <Animated.View
        pointerEvents="none"
        style={[styles.pill, { backgroundColor: palette.pill }, pillStyle]}
      />
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const options = descriptors[route.key]?.options;
        const label = options?.title ?? route.name;
        const icon = TAB_ICONS[route.name as keyof typeof TAB_ICONS] ?? 'pin';
        return (
          <TabSlot
            key={route.key}
            label={label}
            accessibilityLabel={options?.tabBarAccessibilityLabel ?? label}
            icon={icon}
            focused={focused}
            active={palette.primary}
            inactive={palette.muted}
            onLayout={(x, width) => {
              centers.current[index] = x + width / 2;
              if (index === state.index) movePill(index, false);
            }}
            badge={route.name === 'saved' ? savedCount : 0}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (event.defaultPrevented) return;
              if (focused) {
                emitTabReselect(route.name);
                return;
              }
              haptic('selection');
              navigateToTab(route.key);
            }}
          />
        );
      })}
    </Animated.View>
  );
}

function SavedBadge({ count, color }: { count: number; color: string }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const scale = useSharedValue(count > 0 ? 1 : 0);
  useEffect(() => {
    if (count <= 0) {
      scale.value = withTiming(0, { duration: duration.fast });
      return;
    }
    scale.value = reduced ? 1 : withSequence(withSpring(tabBar.badgeOvershoot, spring.default), withSpring(1, spring.default));
  }, [count, reduced, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  if (count <= 0) return null;
  return (
    <Animated.View
      accessibilityLabel={t('tabs.savedCount', { count })}
      style={[styles.badge, { backgroundColor: color }, style]}
    >
      <Animated.Text style={[styles.badgeText, { color: colors.white }]}>{count > 9 ? '9+' : count}</Animated.Text>
    </Animated.View>
  );
}

function TabSlot({
  label,
  accessibilityLabel,
  icon,
  focused,
  active,
  inactive,
  onLayout,
  onPress,
  badge,
}: {
  label: string;
  accessibilityLabel: string;
  icon: (typeof TAB_ICONS)[keyof typeof TAB_ICONS];
  focused: boolean;
  active: string;
  inactive: string;
  badge: number;
  onLayout: (x: number, width: number) => void;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(focused ? 1 : 0);
  const press = useSharedValue(1);
  const [retap, setRetap] = useState(0);
  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: reduced ? duration.instant : duration.fast });
  }, [focused, progress, reduced]);
  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(progress.value, [0, 1], [inactive, active]),
    transform: [{ translateY: (1 - progress.value) * tabBar.lift }],
  }));
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: focused }}
      hitSlop={4}
      onPressIn={() => {
        press.value = withTiming(tabBar.press, { duration: duration.instant });
      }}
      onPressOut={() => {
        press.value = reduced ? 1 : withSpring(1, spring.default);
      }}
      onPress={() => {
        if (focused) setRetap((value) => value + 1);
        onPress();
      }}
      onLayout={(event) => onLayout(event.nativeEvent.layout.x, event.nativeEvent.layout.width)}
      style={styles.tab}
    >
      <Animated.View style={[styles.slot, pressStyle]}>
        <View>
          <TabIcon name={icon} color={focused ? active : inactive} focused={focused} bump={retap} />
          <SavedBadge count={badge} color={active} />
        </View>
        <Animated.Text style={[styles.label, labelStyle]} numberOfLines={1}>
          {label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  blurClip: {
    ...StyleSheet.absoluteFill,
    borderRadius: tabBar.radius,
    overflow: 'hidden',
  },
  bar: {
    position: 'absolute',
    start: tabBar.margin,
    end: tabBar.margin,
    height: tabBar.height,
    borderRadius: tabBar.radius,
    flexDirection: 'row',
    alignItems: 'center',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  tab: {
    flex: 1,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  slot: { alignItems: 'center', gap: 2 },
  badge: {
    position: 'absolute',
    top: -4,
    end: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, lineHeight: 12, fontFamily: fonts.jakartaMedium },
  label: { fontFamily: fonts.jakartaMedium, fontSize: 12, lineHeight: 16, height: 16 },
  pill: {
    position: 'absolute',
    top: (tabBar.height - tabBar.pillHeight) / 2 - tabBar.lift * 4,
    width: tabBar.pillWidth,
    height: tabBar.pillHeight,
    borderRadius: tabBar.pillRadius,
  },
});
