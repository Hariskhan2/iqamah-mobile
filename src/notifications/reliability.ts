import { readBookmarks } from '@/src/saved/cache';
import { exactAlarmGranted, notificationPermission } from './schedule';

export type ReliabilityIssue = 'notifications' | 'exact' | 'azan';

export async function reliabilityIssues(): Promise<ReliabilityIssue[]> {
  const [permission, exact, bookmarks] = await Promise.all([
    notificationPermission(),
    exactAlarmGranted(),
    readBookmarks(),
  ]);
  const issues: ReliabilityIssue[] = [];
  if (permission !== 'granted') issues.push('notifications');
  if (!exact) issues.push('exact');
  if (!bookmarks.some((row) => row.azanEnabled)) issues.push('azan');
  return issues;
}
