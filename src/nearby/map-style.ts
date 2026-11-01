import * as Device from 'expo-device';

export const OPEN_FREE_MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

const rasterStyle = {
  version: 8 as const,
  sources: {
    positron: {
      type: 'raster' as const,
      tiles: ['https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap, © CARTO',
    },
  },
  layers: [{ id: 'positron', type: 'raster' as const, source: 'positron' }],
};

export function mapStyleForDevice(): string | typeof rasterStyle {
  const bytes = Device.totalMemory ?? Number.POSITIVE_INFINITY;
  if (bytes < 3 * 1024 * 1024 * 1024) return rasterStyle;
  return OPEN_FREE_MAP_STYLE;
}
