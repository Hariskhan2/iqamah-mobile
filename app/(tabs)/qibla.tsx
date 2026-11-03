import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Magnetometer } from 'expo-sensors';
import { useTranslation } from 'react-i18next';
import { usePlaceStore } from '@/src/location/place-store';
import { headingDelta, normalizedBearing, qiblaBearing } from '@/src/qibla/bearing';
import { colors } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';

export default function QiblaScreen() {
  const { t } = useTranslation();
  const place = usePlaceStore((state) => state.place);
  const [heading, setHeading] = useState(0);

  useEffect(() => {
    Magnetometer.setUpdateInterval(200);
    const subscription = Magnetometer.addListener((reading) => {
      const degrees = (Math.atan2(reading.y, reading.x) * 180) / Math.PI;
      setHeading((degrees + 360) % 360);
    });
    return () => subscription.remove();
  }, []);

  const bearing = place ? normalizedBearing(qiblaBearing(place.lat, place.lng)) : null;
  const delta = bearing === null ? null : headingDelta(bearing, heading);
  const aligned = delta !== null && Math.abs(delta) <= 10;

  return (
    <View style={styles.screen}>
      <AppText variant="title" accessibilityRole="header">
        {t('tabs.qibla')}
      </AppText>
      {bearing === null || delta === null ? (
        <AppText style={styles.body}>{t('qibla.needPlace')}</AppText>
      ) : (
        <View style={styles.compass}>
          <View style={[styles.arrow, { transform: [{ rotate: `${delta}deg` }] }]} />
          <AppText numeric style={{ color: aligned ? colors.verifiedText : colors.ink }}>
            {Math.round(bearing)}° · {aligned ? t('qibla.aligned') : t('qibla.turn')}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand, padding: 20, paddingTop: 64, gap: 24 },
  body: { color: colors.muted },
  compass: { alignItems: 'center', gap: 24 },
  arrow: {
    width: 8,
    height: 160,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
});
