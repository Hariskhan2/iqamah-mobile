const KAABA = { lat: 21.4225, lng: 39.8262 };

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
