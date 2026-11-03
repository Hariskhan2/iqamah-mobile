import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSavedCount } from '@/src/saved/count';
import { AnimatedTabBar } from '@/src/shared/ui/AnimatedTabBar';

export default function TabLayout() {
  const { t } = useTranslation();
  const savedCount = useSavedCount((state) => state.count);

  return (
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} savedCount={savedCount} />}
      screenOptions={{
        headerShown: false,
        lazy: false,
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
