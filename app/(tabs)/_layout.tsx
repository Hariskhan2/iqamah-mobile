import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, touchTarget } from '@/src/shared/theme/tokens';

export default function TabLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.sand,
          minHeight: touchTarget + 12,
          borderTopColor: '#E4E0D6',
        },
        tabBarItemStyle: { minHeight: touchTarget },
        tabBarLabelStyle: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.nearby'), tabBarAccessibilityLabel: t('tabs.nearby') }} />
      <Tabs.Screen name="saved" options={{ title: t('tabs.saved'), tabBarAccessibilityLabel: t('tabs.saved') }} />
      <Tabs.Screen name="qibla" options={{ title: t('tabs.qibla'), tabBarAccessibilityLabel: t('tabs.qibla') }} />
      <Tabs.Screen
        name="settings"
        options={{ title: t('tabs.settings'), tabBarAccessibilityLabel: t('tabs.settings') }}
      />
    </Tabs>
  );
}
