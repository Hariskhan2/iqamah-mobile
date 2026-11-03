import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSavedCount } from '@/src/saved/count';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppIcon } from '@/src/shared/ui/AppIcon';

export default function TabLayout() {
  const { t } = useTranslation();
  const palette = useColors();
  const savedCount = useSavedCount((state) => state.count);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.muted,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: palette.white,
          marginHorizontal: 16,
          marginBottom: 10,
          height: 64,
          borderRadius: 22,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: palette.line,
          shadowColor: palette.ink,
          shadowOpacity: 0.08,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        },
        tabBarItemStyle: { minHeight: touchTarget },
        tabBarLabelStyle: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.nearby'),
          tabBarAccessibilityLabel: t('tabs.nearby'),
          tabBarIcon: ({ color, focused }) => <AppIcon name="pin" color={String(color)} filled={focused} />,
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: t('tabs.saved'),
          tabBarAccessibilityLabel: t('tabs.saved'),
          tabBarBadge: savedCount > 0 ? savedCount : undefined,
          tabBarIcon: ({ color, focused }) => <AppIcon name="bookmark" color={String(color)} filled={focused} />,
        }}
      />
      <Tabs.Screen
        name="qibla"
        options={{
          title: t('tabs.qibla'),
          tabBarAccessibilityLabel: t('tabs.qibla'),
          tabBarIcon: ({ color, focused }) => <AppIcon name="compass" color={String(color)} filled={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabs.settings'),
          tabBarAccessibilityLabel: t('tabs.settings'),
          tabBarIcon: ({ color, focused }) => <AppIcon name="sliders" color={String(color)} filled={focused} />,
        }}
      />
    </Tabs>
  );
}
