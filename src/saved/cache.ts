import * as SQLite from 'expo-sqlite';
import type { BookmarkDto } from '@/src/api/generated/model';
import type { Session } from '@/src/auth/session';

const STALE_MS = 24 * 60 * 60 * 1000;

type Database = SQLite.SQLiteDatabase;

let opening: Promise<Database> | null = null;

function database(): Promise<Database> {
  opening ??= SQLite.openDatabaseAsync('iqamah.db').then(async (db) => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS bookmarks (
        masjid_id TEXT PRIMARY KEY NOT NULL,
        azan_enabled INTEGER NOT NULL,
        reminder_minutes TEXT NOT NULL,
        include_walk INTEGER NOT NULL,
        sound_id TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS prayer_cache (
        masjid_id TEXT NOT NULL,
        prayer TEXT NOT NULL,
        jamaat_time TEXT,
        trust_level TEXT NOT NULL,
        updated_at TEXT,
        PRIMARY KEY (masjid_id, prayer)
      );
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    `);
    return db;
  });
  return opening;
}

export async function writeBookmarks(rows: BookmarkDto[], syncedAt = new Date().toISOString()): Promise<void> {
  const db = await database();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM bookmarks');
    for (const row of rows) {
      await db.runAsync(
        'INSERT INTO bookmarks (masjid_id, azan_enabled, reminder_minutes, include_walk, sound_id) VALUES (?, ?, ?, ?, ?)',
        row.masjidId,
        row.azanEnabled ? 1 : 0,
        JSON.stringify(row.reminderMinutes),
        row.includeWalk ? 1 : 0,
        row.soundId,
      );
    }
    await db.runAsync('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', 'synced_at', syncedAt);
  });
}

export async function readBookmarks(): Promise<BookmarkDto[]> {
  const db = await database();
  const rows = await db.getAllAsync<{
    masjid_id: string;
    azan_enabled: number;
    reminder_minutes: string;
    include_walk: number;
    sound_id: string;
  }>('SELECT masjid_id, azan_enabled, reminder_minutes, include_walk, sound_id FROM bookmarks');
  return rows.map((row) => ({
    masjidId: row.masjid_id,
    azanEnabled: row.azan_enabled === 1,
    reminderMinutes: JSON.parse(row.reminder_minutes) as number[],
    includeWalk: row.include_walk === 1,
    soundId: row.sound_id,
  }));
}

export async function saveLocalBookmark(row: BookmarkDto, name: string): Promise<number> {
  const db = await database();
  await rememberMasjid(row.masjidId, name);
  await db.runAsync(
    `INSERT INTO bookmarks (masjid_id, azan_enabled, reminder_minutes, include_walk, sound_id)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(masjid_id) DO UPDATE SET
       azan_enabled = excluded.azan_enabled,
       reminder_minutes = excluded.reminder_minutes,
       include_walk = excluded.include_walk,
       sound_id = excluded.sound_id`,
    row.masjidId,
    row.azanEnabled ? 1 : 0,
    JSON.stringify(row.reminderMinutes),
    row.includeWalk ? 1 : 0,
    row.soundId,
  );
  return countBookmarks();
}

export async function removeLocalBookmark(masjidId: string): Promise<number> {
  const db = await database();
  await db.runAsync('DELETE FROM bookmarks WHERE masjid_id = ?', masjidId);
  return countBookmarks();
}

async function countBookmarks(): Promise<number> {
  const db = await database();
  const row = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM bookmarks');
  return row?.count ?? 0;
}

export async function rememberMasjid(id: string, name: string): Promise<void> {
  const db = await database();
  await db.execAsync('CREATE TABLE IF NOT EXISTS masjid_labels (masjid_id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL)');
  await db.runAsync(
    'INSERT INTO masjid_labels (masjid_id, name) VALUES (?, ?) ON CONFLICT(masjid_id) DO UPDATE SET name = excluded.name',
    id,
    name,
  );
}

export async function readMasjidNames(): Promise<Record<string, string>> {
  const db = await database();
  await db.execAsync('CREATE TABLE IF NOT EXISTS masjid_labels (masjid_id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL)');
  const rows = await db.getAllAsync<{ masjid_id: string; name: string }>('SELECT masjid_id, name FROM masjid_labels');
  return Object.fromEntries(rows.map((row) => [row.masjid_id, row.name]));
}

export async function writeMeta(key: string, value: string): Promise<void> {
  const db = await database();
  await db.runAsync(
    'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

export async function readMeta(key: string): Promise<string | null> {
  const db = await database();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key);
  return row?.value ?? null;
}

export async function readSyncedAt(): Promise<string | null> {
  return readMeta('synced_at');
}

export function isStale(syncedAt: string | null, now = Date.now()): boolean {
  if (!syncedAt) return false;
  return now - Date.parse(syncedAt) > STALE_MS;
}

export async function writeSession(session: Session | null): Promise<void> {
  const db = await database();
  if (!session) {
    await db.runAsync('DELETE FROM meta WHERE key = ?', 'session');
    return;
  }
  await db.runAsync(
    'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    'session',
    JSON.stringify(session),
  );
}

export async function readSession(): Promise<Session | null> {
  const db = await database();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', 'session');
  if (!row) return null;
  return JSON.parse(row.value) as Session;
}

export async function readPrayerCache(): Promise<
  { masjidId: string; prayer: string; jamaatTime: string | null; trustLevel: string; updatedAt: string | null }[]
> {
  const db = await database();
  const rows = await db.getAllAsync<{
    masjid_id: string;
    prayer: string;
    jamaat_time: string | null;
    trust_level: string | null;
    updated_at: string | null;
  }>('SELECT masjid_id, prayer, jamaat_time, trust_level, updated_at FROM prayer_cache');
  return rows.map((row) => ({
    masjidId: row.masjid_id,
    prayer: row.prayer,
    jamaatTime: row.jamaat_time,
    trustLevel: row.trust_level ?? 'approximate',
    updatedAt: row.updated_at,
  }));
}

export async function writePrayerCache(
  rows: { masjidId: string; prayer: string; jamaatTime: string | null; trustLevel: string; updatedAt: string | null }[],
): Promise<void> {
  const db = await database();
  for (const row of rows) {
    await db.runAsync(
      `INSERT INTO prayer_cache (masjid_id, prayer, jamaat_time, trust_level, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(masjid_id, prayer) DO UPDATE SET
         jamaat_time = excluded.jamaat_time,
         trust_level = excluded.trust_level,
         updated_at = excluded.updated_at`,
      row.masjidId,
      row.prayer,
      row.jamaatTime,
      row.trustLevel,
      row.updatedAt,
    );
  }
}
