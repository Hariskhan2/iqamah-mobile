const ORDER = ['fajr', 'zuhr', 'asr', 'maghrib', 'isha'] as const;

export function nextJamaatLabel(
  rows: { prayer: string; jamaatTime: string | null }[],
  timezone: string,
  now = new Date(),
): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0);
  const current = (hour === 24 ? 0 : hour) * 60 + minute;
  const slots = ORDER.flatMap((prayer) => {
    const time = rows.find((row) => row.prayer === prayer)?.jamaatTime;
    if (!time) return [];
    const [h, m] = time.split(':').map(Number);
    return [{ prayer, minutes: (h ?? 0) * 60 + (m ?? 0), time: time.slice(0, 5) }];
  });
  const next = slots.find((slot) => slot.minutes >= current) ?? slots[0];
  return next ? `${next.prayer} ${next.time}` : 'Iqamah';
}
