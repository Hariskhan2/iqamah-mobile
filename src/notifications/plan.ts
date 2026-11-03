export type PlannedAlert = {
  at: Date;
  channel: 'azan' | 'reminders';
  prayer: string;
  masjidId: string;
};

const SKIP = new Set(['sunrise']);
const IOS_CAP = 64;

export function planAlerts(input: {
  now: Date;
  bookmarks: { masjidId: string; azanEnabled: boolean; reminderMinutes: number[]; includeWalk: boolean }[];
  times: { masjidId: string; prayer: string; jamaatTime: string | null }[];
  walkMinutes?: number;
}): PlannedAlert[] {
  const alerts: PlannedAlert[] = [];
  for (const bookmark of input.bookmarks) {
    if (!bookmark.azanEnabled) continue;
    const walk = bookmark.includeWalk ? (input.walkMinutes ?? 5) : 0;
    for (const time of input.times) {
      if (time.masjidId !== bookmark.masjidId || !time.jamaatTime || SKIP.has(time.prayer)) continue;
      const jamaat = nextOccurrence(input.now, time.jamaatTime);
      alerts.push({ at: jamaat, channel: 'azan', prayer: time.prayer, masjidId: bookmark.masjidId });
      for (const minutes of bookmark.reminderMinutes) {
        alerts.push({
          at: new Date(jamaat.getTime() - (minutes + walk) * 60_000),
          channel: 'reminders',
          prayer: time.prayer,
          masjidId: bookmark.masjidId,
        });
      }
    }
  }
  return alerts
    .filter((alert) => alert.at.getTime() > input.now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, IOS_CAP);
}

function nextOccurrence(now: Date, hhmm: string): Date {
  const [hour, minute] = hhmm.slice(0, 5).split(':').map(Number);
  const next = new Date(now);
  next.setSeconds(0, 0);
  next.setHours(hour ?? 0, minute ?? 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next;
}
