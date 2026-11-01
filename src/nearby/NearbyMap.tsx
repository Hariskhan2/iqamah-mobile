import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { StyleSheet, View } from 'react-native';
import type { NearbyMasjidDto } from '@/src/api/generated/model';
import { colors } from '@/src/shared/theme/tokens';
import { mapStyleForDevice } from './map-style';

type Props = {
  center: { lat: number; lng: number };
  masjids: NearbyMasjidDto[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function NearbyMap({ center, masjids, selectedId, onSelect }: Props) {
  return (
    <Map mapStyle={mapStyleForDevice()} style={styles.map}>
      <Camera initialViewState={{ center: [center.lng, center.lat], zoom: 14 }} />
      {masjids.map((masjid) => {
        const selected = masjid.id === selectedId;
        return (
          <Marker
            key={masjid.id}
            id={masjid.id}
            lngLat={[masjid.lng, masjid.lat]}
            anchor="bottom"
            onPress={() => onSelect(masjid.id)}
          >
            <View style={[styles.pin, selected && styles.pinSelected]}>
              <View style={styles.dome} />
              <View style={[styles.dot, selected && styles.dotSelected]} />
            </View>
          </Marker>
        );
      })}
    </Map>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  pin: {
    width: 28,
    height: 36,
    alignItems: 'center',
  },
  pinSelected: { width: 36, height: 46 },
  dome: {
    width: 22,
    height: 22,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: colors.primary,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 2,
    backgroundColor: colors.sand,
  },
  dotSelected: { backgroundColor: colors.amber, width: 10, height: 10 },
});
