export type GeocodeHit = {
  lat: number;
  lng: number;
  label: string;
};

const cache = new Map<string, GeocodeHit[]>();

export async function searchPlaces(query: string): Promise<GeocodeHit[]> {
  const key = query.trim().toLowerCase();
  if (key.length < 2) return [];
  const cached = cache.get(key);
  if (cached) return cached;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query.trim())}`;
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Iqamah/0.1 (nearby place search)',
    },
  });
  if (!response.ok) return [];
  const body = (await response.json()) as { lat: string; lon: string; display_name: string }[];
  const hits = body.map((row) => ({
    lat: Number(row.lat),
    lng: Number(row.lon),
    label: row.display_name,
  }));
  cache.set(key, hits);
  return hits;
}
