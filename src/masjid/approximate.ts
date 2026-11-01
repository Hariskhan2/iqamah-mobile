import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes, type CalculationParameters } from 'adhan';
import type { Adjustments, MethodId } from '@/src/settings/prefs';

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
  method?: MethodId | null;
  asr?: 'standard' | 'hanafi' | null;
  highLat?: 'middle_of_night' | 'seventh' | 'twilight_angle' | null;
  adjustments?: Adjustments;
}): { prayer: string; azanTime: string; jamaatTime: string | null; trustLevel: 'approximate' }[] {
  const params = parameters(input.iso2, input.method);
  params.madhab = (input.asr ?? (input.iso2 === 'PK' ? 'hanafi' : 'standard')) === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = highLat(input.highLat ?? (input.iso2 === 'GB' ? 'seventh' : 'middle_of_night'));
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
    const adjust = input.adjustments?.[prayer as keyof Adjustments] ?? 0;
    const adjusted = addMinutes(azanTime, adjust);
    const offset = OFFSET[prayer];
    return {
      prayer,
      azanTime: adjusted,
      jamaatTime: offset == null ? null : addMinutes(adjusted, offset),
      trustLevel: 'approximate' as const,
    };
  });
}

function parameters(iso2: string, method?: MethodId | null): CalculationParameters {
  const chosen = method ?? (iso2 === 'PK' ? 'karachi' : iso2 === 'ID' ? 'singapore' : 'moonsighting');
  if (chosen === 'singapore') return CalculationMethod.Singapore();
  if (chosen === 'moonsighting') return CalculationMethod.MoonsightingCommittee();
  if (chosen === 'mwl') return CalculationMethod.MuslimWorldLeague();
  if (chosen === 'isna') return CalculationMethod.NorthAmerica();
  if (chosen === 'egyptian') return CalculationMethod.Egyptian();
  if (chosen === 'umm_al_qura') return CalculationMethod.UmmAlQura();
  return CalculationMethod.Karachi();
}

function highLat(rule: 'middle_of_night' | 'seventh' | 'twilight_angle') {
  if (rule === 'seventh') return HighLatitudeRule.SeventhOfTheNight;
  if (rule === 'twilight_angle') return HighLatitudeRule.TwilightAngle;
  return HighLatitudeRule.MiddleOfTheNight;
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
