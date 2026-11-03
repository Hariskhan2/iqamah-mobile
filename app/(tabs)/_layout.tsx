import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'react-native-reanimated';
import { useSavedCount } from '@/src/saved/count';
import { duration } from '@/src/shared/theme/motion';
import { AnimatedTabBar } from '@/src/shared/ui/AnimatedTabBar';

export default function TabLayout() {
  const { t } = useTranslation();
  const savedCount = useSavedCount((state) => state.count);
  const reduced = useReducedMotion();

  return (
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} savedCount={savedCount} />}
      screenOptions={{
        headerShown: false,
        lazy: false,
        // `none` skips the scene style, so reduced motion uses a 100 ms fade with no shift.
        animation: reduced ? 'fade' : 'shift',
        transitionSpec: reduced
          ? { animation: 'timing', config: { duration: duration.instant } }
          : undefined,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.nearby'),
          tabBarAccessibilityLabel: t('tabs.nearby'),
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: t('tabs.saved'),
          tabBarAccessibilityLabel: t('tabs.saved'),
        }}
      />
      <Tabs.Screen
        name="qibla"
        options={{
          title: t('tabs.qibla'),
          tabBarAccessibilityLabel: t('tabs.qibla'),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabs.settings'),
          tabBarAccessibilityLabel: t('tabs.settings'),
        }}
      />
    </Tabs>
  );
}
