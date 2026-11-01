import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from 'adhan';

const OFFSET: Record<string, number | null> = {
  fajr: 20,
  sunrise: null,
  zuhr: 15,
  asr: 15,
  maghrib: 5,
  isha: 15,
};

export function deviceApproximate(input: {
  lat: number;
  lng: number;
  iso2: string;
  timeZone: string;
  date?: Date;
}): { prayer: string; azanTime: string; jamaatTime: string | null; trustLevel: 'approximate' }[] {
  const params =
    input.iso2 === 'PK'
      ? CalculationMethod.Karachi()
      : input.iso2 === 'ID'
        ? CalculationMethod.Singapore()
        : CalculationMethod.MoonsightingCommittee();
  params.madhab = input.iso2 === 'PK' ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule =
    input.iso2 === 'GB' ? HighLatitudeRule.SeventhOfTheNight : HighLatitudeRule.MiddleOfTheNight;
  const times = new PrayerTimes(new Coordinates(input.lat, input.lng), input.date ?? new Date(), params);
  const zone = input.timeZone || 'UTC';
  const clocks = {
    fajr: clock(times.fajr, zone),
    sunrise: clock(times.sunrise, zone),
    zuhr: clock(times.dhuhr, zone),
    asr: clock(times.asr, zone),
    maghrib: clock(times.maghrib, zone),
    isha: clock(times.isha, zone),
  };
  return Object.entries(clocks).map(([prayer, azanTime]) => {
    const offset = OFFSET[prayer];
    return {
      prayer,
      azanTime,
      jamaatTime: offset == null ? null : addMinutes(azanTime, offset),
      trustLevel: 'approximate' as const,
    };
  });
}

function clock(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const hour = parts.find((part) => part.type === 'hour')?.value ?? '00';
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '00';
  return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
}

function addMinutes(hhmm: string, minutes: number): string {
  const [hour, minute] = hhmm.split(':').map(Number);
  const total = (((hour ?? 0) * 60 + (minute ?? 0) + minutes) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
