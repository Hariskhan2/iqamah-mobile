import * as Location from 'expo-location';

export async function readDeviceLocation(): Promise<
  { ok: true; lat: number; lng: number } | { ok: false }
> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') return { ok: false };
    if (!(await Location.hasServicesEnabledAsync())) return { ok: false };
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return { ok: true, lat: position.coords.latitude, lng: position.coords.longitude };
  } catch {
    return { ok: false };
  }
}
