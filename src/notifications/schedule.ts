import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { readBookmarks, readPrayerCache } from '@/src/saved/cache';
import { publishWidget } from '@/src/widget/publish';
import { planAlerts } from './plan';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function notificationPermission(): Promise<'granted' | 'undetermined'> {
  const status = await Notifications.getPermissionsAsync();
  return status.granted ? 'granted' : 'undetermined';
}

export async function askNotificationPermission(): Promise<boolean> {
  const status = await Notifications.requestPermissionsAsync();
  return status.granted;
}

export async function exactAlarmGranted(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const status = await Notifications.getExactAlarmPermissionsAsync();
  return status.granted;
}

export async function openExactAlarmSettings(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.requestExactAlarmPermissionsAsync();
}

export async function rescheduleSavedAlerts(): Promise<number> {
  await publishWidget();
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return 0;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('azan', {
      name: 'Azan',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'azan.wav',
    });
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    await Notifications.setNotificationChannelAsync('time_changed', {
      name: 'Time changed',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const bookmarks = await readBookmarks();
  const times = await readPrayerCache();
  const alerts = planAlerts({ now: new Date(), bookmarks, times });
  await Notifications.cancelAllScheduledNotificationsAsync();
  const sounds = new Map(bookmarks.map((bookmark) => [bookmark.masjidId, soundFile(bookmark.soundId)]));
  for (const alert of alerts) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: alert.channel === 'azan' ? 'Azan' : 'Reminder',
        body: alert.prayer,
        sound: alert.channel === 'azan' ? sounds.get(alert.masjidId) : undefined,
        data: { masjidId: alert.masjidId, channel: alert.channel },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: alert.at,
        channelId: alert.channel,
      },
    });
  }
  return alerts.length;
}

function soundFile(soundId: string): string {
  if (soundId === 'tone') return 'azan_tone.wav';
  if (soundId === 'soft') return 'azan_soft.wav';
  return 'azan.wav';
}
