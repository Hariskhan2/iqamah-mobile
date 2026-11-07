import * as Device from 'expo-device';

export const OPEN_FREE_MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

function rasterStyle() {
  const key = process.env.EXPO_PUBLIC_CARTO_API_KEY;
  const tiles = key
    ? `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${key}`
    : 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';
  return {
    version: 8 as const,
    sources: {
      voyager: {
        type: 'raster' as const,
        tiles: [tiles],
        tileSize: 256,
        attribution: '© OpenStreetMap, © CARTO',
      },
    },
    layers: [{ id: 'voyager', type: 'raster' as const, source: 'voyager' }],
  };
}

export function mapStyleForDevice(): string | ReturnType<typeof rasterStyle> {
  const bytes = Device.totalMemory ?? Number.POSITIVE_INFINITY;
  if (bytes < 3 * 1024 * 1024 * 1024) return rasterStyle();
  return OPEN_FREE_MAP_STYLE;
}
