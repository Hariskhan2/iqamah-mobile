import * as Haptics from 'expo-haptics';
import { usePrefsStore } from '@/src/settings/prefs';

export function haptic(kind: 'light' | 'success' | 'warning'): void {
  if (!usePrefsStore.getState().haptics) return;
  if (kind === 'light') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  if (kind === 'success') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  if (kind === 'warning') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
}
