import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

const verified = new Set(['community_verified', 'masjid_verified']);

export function TrustBadge({ level }: { level: string }) {
  const { t } = useTranslation();
  const strong = verified.has(level);
  return (
    <View style={[styles.badge, { backgroundColor: strong ? colors.verifiedBg : colors.alertBg }]}>
      <AppText style={{ color: strong ? colors.verifiedText : colors.alertText }}>
        {t(`trust.${level}`, { defaultValue: level })}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start' },
});
