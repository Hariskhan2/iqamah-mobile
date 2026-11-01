const INDIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function shapeDigits(value: string, digits: 'western' | 'arabic_indic'): string {
  if (digits === 'western') return value;
  return value.replace(/\d/g, (digit) => INDIC[Number(digit)] ?? digit);
}

export function formatClock(hhmm: string, clock: '12' | '24'): string {
  if (clock === '24') return hhmm;
  const [hourText, minute] = hhmm.split(':');
  const hour = Number(hourText);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const twelve = hour % 12 || 12;
  return `${twelve}:${minute} ${suffix}`;
}

export function formatDistance(meters: number, unit: 'km' | 'mi'): string {
  if (unit === 'mi') return `${(meters / 1609.344).toFixed(2)} mi`;
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}

export function hijriLabel(offset: number): string {
  const date = new Date(Date.now() + offset * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-u-ca-islamic', { day: 'numeric', month: 'long' }).format(date);
}
