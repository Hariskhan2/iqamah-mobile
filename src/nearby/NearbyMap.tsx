import { useEffect, useRef } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { Camera, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useIsFocused } from 'expo-router';
import type { NearbyMasjidDto } from '@/src/api/generated/model';
import { duration, spring } from '@/src/shared/theme/motion';
import { useColors } from '@/src/shared/theme/useColors';
import { MasjidPin } from '@/src/shared/ui/MasjidPin';
import { mapStyleForDevice } from './map-style';

type Props = {
  center: { lat: number; lng: number };
  masjids: NearbyMasjidDto[];
  selectedId: string | null;
  paddingBottom: number;
  recenterKey: number;
  onSelect: (id: string) => void;
};

export function NearbyMap({ center, masjids, selectedId, paddingBottom, recenterKey, onSelect }: Props) {
  const camera = useRef<CameraRef>(null);
  const palette = useColors();

  useEffect(() => {
    const selected = masjids.find((masjid) => masjid.id === selectedId);
    const target = selected ?? center;
    camera.current?.easeTo({
      center: [target.lng, target.lat],
      zoom: 14,
      duration: duration.slow,
      easing: 'ease',
      padding: { top: 24, right: 24, bottom: paddingBottom, left: 24 },
    });
  }, [center.lat, center.lng, masjids.length, paddingBottom, recenterKey, selectedId]);

  return (
    <Map mapStyle={mapStyleForDevice()} style={styles.map}>
      <Camera ref={camera} initialViewState={{ center: [center.lng, center.lat], zoom: 14 }} />
      <Marker id="user" lngLat={[center.lng, center.lat]} anchor="center">
        <UserDot color={palette.primary} />
      </Marker>
      {masjids.map((masjid, index) => (
        <Marker
          key={masjid.id}
          id={masjid.id}
          lngLat={[masjid.lng, masjid.lat]}
          anchor="bottom"
          onPress={() => onSelect(masjid.id)}
        >
          <AnimatedPin index={index} selected={masjid.id === selectedId} />
        </Marker>
      ))}
    </Map>
  );
}

function AnimatedPin({ index, selected }: { index: number; selected: boolean }) {
  const reduced = useReducedMotion();
  const appeared = useRef(false);
  const scale = useSharedValue(reduced ? 1 : 0.6);
  const opacity = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    const delay = reduced ? 0 : Math.min(index, 6) * duration.stagger;
    const timer = setTimeout(() => {
      appeared.current = true;
      opacity.value = withTiming(1, { duration: reduced ? 0 : duration.fast });
    }, delay);
    return () => clearTimeout(timer);
  }, [index, opacity, reduced]);
  useEffect(() => {
    const delay = reduced || appeared.current ? 0 : Math.min(index, 6) * duration.stagger;
    const timer = setTimeout(() => {
      scale.value = reduced ? (selected ? 1.25 : 1) : withSpring(selected ? 1.25 : 1, spring.default);
    }, delay);
    return () => clearTimeout(timer);
  }, [index, reduced, scale, selected]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={style}>
      <MasjidPin selected={selected} />
    </Animated.View>
  );
}

function UserDot({ color }: { color: string }) {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const scale = useSharedValue(1);
  useEffect(() => {
    function pause() {
      cancelAnimation(scale);
      scale.value = 1;
    }
    function play() {
      pause();
      scale.value = withRepeat(withTiming(1.35, { duration: duration.pulse }), -1, true);
    }
    const canPulse = focused && !reduced;
    if (canPulse && AppState.currentState === 'active') play();
    else pause();
    const sub = AppState.addEventListener('change', (state) => {
      if (canPulse && state === 'active') play();
      else pause();
    });
    return () => {
      sub.remove();
      pause();
    };
  }, [focused, reduced, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  dot: { width: 16, height: 16, borderRadius: 8 },
});
