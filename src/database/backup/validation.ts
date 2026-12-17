import { PROFILE_TABLES, type ProfileTableName } from '../db';
import { CURRENT_SCHEMA_VERSION } from '../migrations';

export const BACKUP_FORMAT = 'japanese-learning-backup';

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  profileId: string;
  data: Partial<Record<ProfileTableName, unknown[]>>;
}

type FieldType = 'string' | 'number' | 'boolean' | 'array' | 'object';
type FieldSpec = FieldType | `${FieldType}?`;

/** Minimal required shape of each table's records. Extra fields are allowed. */
const SCHEMAS: Record<ProfileTableName, Record<string, FieldSpec>> = {
  profiles: { id: 'string', name: 'string', createdAt: 'number' },
  settings: { id: 'string', profileId: 'string' },
  gameState: { id: 'string', profileId: 'string', xp: 'number', coins: 'number', streakCurrent: 'number', streakLongest: 'number', streakFreezes: 'number', activeCompanionId: 'string', decorationIds: 'array' },
  characterProgress: { id: 'string', profileId: 'string', itemId: 'string', moduleId: 'string', correct: 'number', incorrect: 'number', streak: 'number', lapses: 'number', learnedAt: 'number?', traceSessions: 'number', freehandSessions: 'number', writingBest: 'number' },
  reviewItems: { id: 'string', profileId: 'string', itemId: 'string', box: 'number', dueAt: 'number', reviewCount: 'number' },
  lessonProgress: { id: 'string', profileId: 'string', lessonId: 'string', status: 'string', attempts: 'number', bestAccuracy: 'number' },
  quizAttempts: { id: 'string', profileId: 'string', kind: 'string', total: 'number', correct: 'number', accuracy: 'number', finishedAt: 'number', answers: 'array' },
  achievements: { id: 'string', profileId: 'string', achievementId: 'string', unlockedAt: 'number' },
  inventory: { id: 'string', profileId: 'string', itemId: 'string', category: 'string' },
  companions: { id: 'string', profileId: 'string', companionId: 'string' },
  collections: { id: 'string', profileId: 'string', collectibleId: 'string' },
  missionProgress: { id: 'string', profileId: 'string', date: 'string', missionId: 'string', progress: 'number', target: 'number' },
  rewardLedger: { id: 'string', profileId: 'string', key: 'string', xp: 'number', coins: 'number' },
  activityLog: { profileId: 'string', date: 'string', at: 'number', type: 'string' },
  skillProgress: { id: 'string', profileId: 'string', kind: 'string', skillId: 'string', attempts: 'number', bestAccuracy: 'number' },
  reviewLog: { profileId: 'string', itemId: 'string', at: 'number', grade: 'string', box: 'number' },
  dailySessions: { id: 'string', profileId: 'string', date: 'string', steps: 'array' },
};

const MAX_RECORDS_PER_TABLE = 200_000;

function checkType(value: unknown, spec: FieldSpec): boolean {
  const optional = spec.endsWith('?');
  const type = (optional ? spec.slice(0, -1) : spec) as FieldType;
  if (value === undefined || value === null) return optional;
  switch (type) {
    case 'array':
      return Array.isArray(value);
    case 'object':
      return typeof value === 'object' && !Array.isArray(value);
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    default:
      return typeof value === type;
  }
}

export type ValidationResult = { ok: true; backup: BackupFile; counts: Record<string, number> } | { ok: false; errors: string[] };

/** Validates parsed JSON as a backup file. Never throws. */
export function validateBackup(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, errors: ['The file is not a backup: expected a JSON object.'] };
  }
  const file = input as Record<string, unknown>;
  if (file.format !== BACKUP_FORMAT) errors.push('This JSON file is not a Japanese Learning Adventure backup.');
  if (typeof file.schemaVersion !== 'number' || !Number.isInteger(file.schemaVersion)) {
    errors.push('The backup has no valid schema version.');
  } else if (file.schemaVersion > CURRENT_SCHEMA_VERSION) {
    errors.push(`This backup was made by a newer version of the app (schema ${file.schemaVersion}; this app supports up to ${CURRENT_SCHEMA_VERSION}). Update the app first.`);
  } else if (file.schemaVersion < 1) {
    errors.push('The backup schema version is not supported.');
  }
  if (typeof file.profileId !== 'string' || !file.profileId) errors.push('The backup has no profile ID.');
  if (typeof file.data !== 'object' || file.data === null || Array.isArray(file.data)) {
    errors.push('The backup has no data section.');
  }
  if (errors.length > 0) return { ok: false, errors };

  const data = file.data as Record<string, unknown>;
  const counts: Record<string, number> = {};
  for (const table of PROFILE_TABLES) {
    const rows = data[table];
    if (rows === undefined) {
      counts[table] = 0;
      continue;
    }
    if (!Array.isArray(rows)) {
      errors.push(`"${table}" should be a list of records.`);
      continue;
    }
    if (rows.length > MAX_RECORDS_PER_TABLE) {
      errors.push(`"${table}" has too many records.`);
      continue;
    }
    counts[table] = rows.length;
    const schema = SCHEMAS[table];
    const ids = new Set<unknown>();
    rows.forEach((row, index) => {
      if (errors.length > 20) return;
      if (typeof row !== 'object' || row === null) {
        errors.push(`${table}[${index}] is not a record.`);
        return;
      }
      const record = row as Record<string, unknown>;
      for (const [field, spec] of Object.entries(schema)) {
        if (!checkType(record[field], spec)) errors.push(`${table}[${index}].${field} is missing or has the wrong type.`);
      }
      if (record.profileId !== undefined && record.profileId !== file.profileId) {
        errors.push(`${table}[${index}] belongs to a different profile.`);
      }
      if (record.id !== undefined) {
        if (ids.has(record.id)) errors.push(`${table} contains a duplicate record ID (${String(record.id)}).`);
        ids.add(record.id);
      }
    });
  }
  const game = data.gameState;
  if (Array.isArray(game)) {
    for (const g of game as Record<string, unknown>[]) {
      if (typeof g.xp === 'number' && g.xp < 0) errors.push('gameState.xp cannot be negative.');
      if (typeof g.coins === 'number' && g.coins < 0) errors.push('gameState.coins cannot be negative.');
    }
  }
  if (!Array.isArray(data.profiles) || data.profiles.length !== 1) errors.push('The backup must contain exactly one profile.');
  if (!Array.isArray(game) || game.length !== 1) errors.push('The backup must contain exactly one game state.');

  if (errors.length > 0) return { ok: false, errors: errors.slice(0, 20) };
  return { ok: true, backup: input as BackupFile, counts };
}
