type Parts = { year: number; month: number; day: number; hour: number; minute: number };

export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function zoneParts(date: Date, zone: string): Parts {
  const bag = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  const hour = Number(bag.hour);
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour: hour === 24 ? 0 : hour,
    minute: Number(bag.minute),
  };
}

function offsetMs(zone: string, instant: Date): number {
  const parts = zoneParts(instant, zone);
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  const trimmed = instant.getTime() - instant.getSeconds() * 1000 - instant.getMilliseconds();
  return wall - trimmed;
}

export function minutesUntil(hhmm: string, zone: string, now = new Date()): number | null {
  const match = /^(\d{2}):(\d{2})/.exec(hhmm);
  if (!match) return null;
  const source = zoneParts(now, zone);
  const guess = new Date(Date.UTC(source.year, source.month - 1, source.day, Number(match[1]), Number(match[2])));
  let instant = new Date(guess.getTime() - offsetMs(zone, guess));
  instant = new Date(guess.getTime() - offsetMs(zone, instant));
  return Math.round((instant.getTime() - now.getTime()) / 60000);
}

export function clockInZone(hhmm: string, sourceZone: string, targetZone: string, now = new Date()): string {
  const match = /^(\d{2}):(\d{2})/.exec(hhmm);
  if (!match || sourceZone === targetZone) return hhmm.slice(0, 5);
  const source = zoneParts(now, sourceZone);
  const guess = new Date(Date.UTC(source.year, source.month - 1, source.day, Number(match[1]), Number(match[2])));
  let instant = new Date(guess.getTime() - offsetMs(sourceZone, guess));
  instant = new Date(guess.getTime() - offsetMs(sourceZone, instant));
  const target = zoneParts(instant, targetZone);
  return `${String(target.hour).padStart(2, '0')}:${String(target.minute).padStart(2, '0')}`;
}
