import { readMeta, writeMeta } from '@/src/saved/cache';

const TWO_WEEKS = 14 * 24 * 60 * 60 * 1000;

export const analyticsEvents = [
  'welcome_view',
  'location_allow',
  'location_deny',
  'city_search',
  'nearby_view',
  'masjid_open',
  'save',
  'signin_sheet',
  'signin_success',
  'azan_on',
  'notify_allow',
  'report_submit',
  'qibla_aligned',
  'settings_open',
] as const;

export type AnalyticsEvent = (typeof analyticsEvents)[number];

export async function track(name: AnalyticsEvent): Promise<void> {
  const raw = await readMeta('analytics');
  let rows: { name: string; at: string }[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { name: string; at: string }[];
      if (Array.isArray(parsed)) rows = parsed;
    } catch {
      rows = [];
    }
  }
  const next = [...rows, { name, at: new Date().toISOString() }].slice(-100);
  await writeMeta('analytics', JSON.stringify(next));
}

export async function maybeAskForReview(): Promise<void> {
  const now = Date.now();
  const first = await readMeta('first_open');
  if (!first) {
    await writeMeta('first_open', String(now));
    return;
  }
  if (await readMeta('review_prompted')) return;
  if (now - Number(first) < TWO_WEEKS) return;
  try {
    const storeReview = await import('expo-store-review');
    if (!(await storeReview.isAvailableAsync())) return;
    await storeReview.requestReview();
    await writeMeta('review_prompted', '1');
  } catch {
    // The installed dev client was built before expo-store-review.
  }
}
