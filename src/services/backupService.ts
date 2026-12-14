import type { Table } from 'dexie';
import { db, PROFILE_TABLES, profileTables, type ProfileTableName } from '../database/db';
import { CURRENT_SCHEMA_VERSION } from '../database/migrations';
import { ensureProfile, getActiveProfileId } from '../database/init';
import { BACKUP_FORMAT, validateBackup, type BackupFile, type ValidationResult } from '../database/backup/validation';
import type { BackupRecord } from '../types/db';
import { DEFAULT_SETTINGS } from '../types/settings';

/**
 * JSON backup / restore. IndexedDB stays the source of truth; JSON is only a
 * portable copy.
 *
 * Import is REPLACE: the current profile's data is replaced by the backup.
 * The flow is designed so progress is never silently lost:
 *   1. parse and validate the file (no writes),
 *   2. the UI asks for explicit confirmation,
 *   3. a safety backup of the current data is committed in its OWN transaction,
 *   4. the replacement runs in a single transaction: if anything fails, Dexie
 *      rolls it back and the original data is untouched,
 *   5. the safety backup remains available under Settings → Recovery points.
 */

export const BACKUP_FILENAME = 'japanese-learning-backup.json';
const MAX_INTERNAL_BACKUPS = 10;
const appVersion = () => (typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'unknown');

function tableOf(name: ProfileTableName) {
  return db[name];
}

/** Reads all learner data for the profile into a backup object. */
export async function createBackup(profileId: string = getActiveProfileId()): Promise<BackupFile> {
  const data: BackupFile['data'] = {};
  await db.transaction('r', profileTables(), async () => {
    for (const name of PROFILE_TABLES) {
      const table = tableOf(name);
      data[name] = name === 'profiles' || name === 'settings' || name === 'gameState'
        ? (await table.where('id').equals(profileId).toArray())
        : await (table as typeof db.characterProgress).where('profileId').equals(profileId).toArray();
    }
  });
  return {
    format: BACKUP_FORMAT,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion: appVersion(),
    exportedAt: new Date().toISOString(),
    profileId,
    data,
  };
}

export async function exportBackupJson(): Promise<string> {
  return JSON.stringify(await createBackup(), null, 2);
}

/** Parses and validates backup text without writing anything. */
export function parseBackup(text: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['The file is not valid JSON. Choose a file exported from this app.'] };
  }
  return validateBackup(parsed);
}

/** Commits a safety copy of the current data in its own transaction. */
export async function createSafetyBackup(reason: BackupRecord['reason']): Promise<number> {
  const payload = JSON.stringify(await createBackup());
  const id = await db.transaction('rw', db.backups, async () => {
    const newId = await db.backups.add({
      createdAt: Date.now(),
      reason,
      appVersion: appVersion(),
      schemaVersion: CURRENT_SCHEMA_VERSION,
      payload,
      sizeBytes: payload.length,
    });
    const all = await db.backups.orderBy('createdAt').toArray();
    const excess = all.length - MAX_INTERNAL_BACKUPS;
    if (excess > 0) await db.backups.bulkDelete(all.slice(0, excess).map((b) => b.id!));
    return newId;
  });
  return id;
}

async function deleteProfileData(profileId: string): Promise<void> {
  for (const name of PROFILE_TABLES) {
    if (name === 'profiles' || name === 'settings' || name === 'gameState') await (tableOf(name) as Table<unknown, string>).delete(profileId);
    else await (tableOf(name) as typeof db.characterProgress).where('profileId').equals(profileId).delete();
  }
}

/** Rewrites a record from the backup's profile ID to the active profile ID. */
function rehome(record: Record<string, unknown>, from: string, to: string): Record<string, unknown> {
  if (from === to) return record;
  const out = { ...record };
  if (out.profileId === from) out.profileId = to;
  if (typeof out.id === 'string') {
    if (out.id === from) out.id = to;
    else if (out.id.startsWith(`${from}:`)) out.id = to + out.id.slice(from.length);
  }
  return out;
}

/**
 * Replaces the active profile with a validated backup in ONE transaction.
 * Call createSafetyBackup first (importBackup does both).
 */
export async function replaceProfileData(backup: BackupFile): Promise<void> {
  const profileId = getActiveProfileId();
  await db.transaction('rw', profileTables(), async () => {
    await deleteProfileData(profileId);
    for (const name of PROFILE_TABLES) {
      const rows = (backup.data[name] ?? []) as Record<string, unknown>[];
      if (rows.length === 0) continue;
      let prepared = rows.map((r) => rehome(r, backup.profileId, profileId));
      if (name === 'activityLog') prepared = prepared.map(({ id: _id, ...rest }) => rest);
      if (name === 'settings') prepared = prepared.map((s) => ({ ...DEFAULT_SETTINGS, ...s }));
      await (tableOf(name) as unknown as { bulkAdd(rows: unknown[]): Promise<unknown> }).bulkAdd(prepared);
    }
    // Fill anything an older backup didn't include (e.g. starter items), inside the same transaction.
    await ensureProfile(profileId);
  });
}

export interface ImportOutcome {
  safetyBackupId: number;
}

/** Full import: safety backup (committed separately), then transactional replace. */
export async function importBackup(backup: BackupFile): Promise<ImportOutcome> {
  const safetyBackupId = await createSafetyBackup('before-import');
  await replaceProfileData(backup);
  return { safetyBackupId };
}

/** Erases all learning progress after committing a safety backup. */
export async function resetProgress(): Promise<ImportOutcome> {
  const safetyBackupId = await createSafetyBackup('before-reset');
  const profileId = getActiveProfileId();
  // Delete and recreate the starter profile atomically, so no reader ever sees an empty profile.
  await db.transaction('rw', profileTables(), async () => {
    await deleteProfileData(profileId);
    await ensureProfile(profileId);
  });
  return { safetyBackupId };
}

export function listInternalBackups(): Promise<BackupRecord[]> {
  return db.backups.orderBy('createdAt').reverse().toArray();
}

/** Restores an internal recovery point (itself protected by a new safety backup). */
export async function restoreInternalBackup(id: number): Promise<void> {
  const record = await db.backups.get(id);
  if (!record) throw new Error('That recovery point no longer exists.');
  const result = parseBackup(record.payload);
  if (!result.ok) throw new Error(`The recovery point is damaged: ${result.errors[0] ?? 'unknown error'}`);
  await createSafetyBackup('manual');
  await replaceProfileData(result.backup);
}

export async function deleteInternalBackup(id: number): Promise<void> {
  await db.backups.delete(id);
}

/** Triggers a browser download of the backup file. */
export function downloadText(text: string, filename: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
