const KAABA = { lat: 21.4225, lng: 39.8262 };

export function kaabaDistanceM(lat: number, lng: number): number {
  const earth = 6371000;
  const fromLat = (lat * Math.PI) / 180;
  const toLat = (KAABA.lat * Math.PI) / 180;
  const dLat = ((KAABA.lat - lat) * Math.PI) / 180;
  const dLng = ((KAABA.lng - lng) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(fromLat) * Math.cos(toLat) * Math.sin(dLng / 2) ** 2;
  return 2 * earth * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function qiblaBearing(lat: number, lng: number): number {
  const phi1 = (lat * Math.PI) / 180;
  const phi2 = (KAABA.lat * Math.PI) / 180;
  const deltaLng = ((KAABA.lng - lng) * Math.PI) / 180;
  const y = Math.sin(deltaLng);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLng);
  return (Math.atan2(y, x) * 180) / Math.PI;
}

export function headingDelta(bearing: number, heading: number): number {
  return ((bearing - heading + 540) % 360) - 180;
}

export function normalizedBearing(bearing: number): number {
  return (bearing + 360) % 360;
}
