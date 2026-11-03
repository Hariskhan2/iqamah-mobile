import { Platform } from 'react-native';
import { ExtensionStorage } from '@bacons/apple-targets';
import { deviceTimeZone } from '@/src/modes/local-time';
import { readPrayerCache, writeMeta } from '@/src/saved/cache';
import { nextJamaatLabel } from './next-jamaat';

const APP_GROUP = 'group.com.iqamah.app';
const storage = new ExtensionStorage(APP_GROUP);

export async function publishWidget(now = new Date()): Promise<string> {
  const rows = await readPrayerCache();
  const label = nextJamaatLabel(rows, deviceTimeZone(), now);
  await writeMeta('widget_next', label);
  if (Platform.OS === 'ios') {
    storage.set('widget_next', label);
    ExtensionStorage.reloadWidget('IqamahWidget');
  }
  return label;
}
