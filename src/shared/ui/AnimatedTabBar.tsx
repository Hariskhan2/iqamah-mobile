/**
 * Adding a fifth tab: add one Tabs.Screen in app/(tabs)/_layout.tsx and one
 * entry in TAB_ICONS. onLayout measures the new slot, and the pill follows
 * state.index. Do not hardcode the tab count.
 */
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';
import { tabBar } from '@/src/shared/theme/motion';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { TabIcon } from '@/src/shared/ui/TabIcon';

const TAB_ICONS = {
  index: 'pin',
  saved: 'bookmark',
  qibla: 'compass',
  settings: 'sliders',
} as const;

export function AnimatedTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const palette = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: palette.white,
          bottom: insets.bottom + tabBar.margin,
          shadowColor: palette.ink,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const options = descriptors[route.key]?.options;
        const label = options?.title ?? route.name;
        const icon = TAB_ICONS[route.name as keyof typeof TAB_ICONS] ?? 'pin';
        const color = focused ? palette.primary : palette.muted;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            accessibilityState={{ selected: focused }}
            hitSlop={4}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={styles.tab}
          >
            <TabIcon name={icon} color={color} focused={focused} />
            <AppText style={[styles.label, { color }]} numberOfLines={1}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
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
  label: { fontSize: 12, lineHeight: 16, height: 16 },
});
