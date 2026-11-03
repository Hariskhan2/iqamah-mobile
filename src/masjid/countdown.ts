const ORDER = ['fajr', 'dhuhr', 'zuhr', 'asr', 'maghrib', 'isha'] as const;

export function minutesUntilNext(timezone: string, times: { prayer: string; jamaatTime: string | null }[], now = new Date()): number | null {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0);
  const current = hour * 60 + minute;
  const upcoming = ORDER.map((prayer) => times.find((row) => row.prayer === prayer)?.jamaatTime)
    .filter((value): value is string => Boolean(value))
    .map((value) => {
      const [h, m] = value.split(':').map(Number);
      return (h ?? 0) * 60 + (m ?? 0);
    })
    .filter((value) => value >= current);
  const target = upcoming[0];
  if (target === undefined) return null;
  return target - current;
}

export function nextPrayerName(
  timezone: string,
  times: { prayer: string; jamaatTime: string | null }[],
  now = new Date(),
): string | null {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0);
  const current = (hour === 24 ? 0 : hour) * 60 + minute;
  const upcoming = ORDER.flatMap((prayer) => {
    const value = times.find((row) => row.prayer === prayer)?.jamaatTime;
    if (!value) return [];
    const [h, m] = value.split(':').map(Number);
    return [{ prayer, minutes: (h ?? 0) * 60 + (m ?? 0) }];
  }).filter((row) => row.minutes >= current);
  return upcoming[0]?.prayer ?? null;
}
