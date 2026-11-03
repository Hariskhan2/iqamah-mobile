import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSavedCount } from '@/src/saved/count';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';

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
          backgroundColor: palette.sand,
          minHeight: touchTarget + 12,
          borderTopColor: palette.line,
        },
        tabBarItemStyle: { minHeight: touchTarget },
        tabBarLabelStyle: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.nearby'), tabBarAccessibilityLabel: t('tabs.nearby') }} />
      <Tabs.Screen
        name="saved"
        options={{
          title: t('tabs.saved'),
          tabBarAccessibilityLabel: t('tabs.saved'),
          tabBarBadge: savedCount > 0 ? savedCount : undefined,
        }}
      />
      <Tabs.Screen name="qibla" options={{ title: t('tabs.qibla'), tabBarAccessibilityLabel: t('tabs.qibla') }} />
      <Tabs.Screen
        name="settings"
        options={{ title: t('tabs.settings'), tabBarAccessibilityLabel: t('tabs.settings') }}
      />
    </Tabs>
  );
}
