import type { Dexie, Transaction } from 'dexie';
import type { ActivityRecord, QuizAttemptRecord, SettingsRecord } from '../types/db';
import { DEFAULT_SETTINGS } from '../types/settings';
import { toLocalDateKey } from '../utils/date';

/**
 * Ordered schema history. Never edit a released version: add a new entry with
 * the changed store definitions and an `upgrade` function that migrates data.
 *
 * Index syntax (Dexie): first entry is the primary key, `++` = auto-increment,
 * `[a+b]` = compound index.
 */
export interface SchemaVersion {
  version: number;
  description: string;
  stores: Record<string, string | null>;
  upgrade?: (tx: Transaction) => Promise<void>;
}

export const SCHEMA_VERSIONS: readonly SchemaVersion[] = [
  {
    version: 1,
    description: 'Initial learning, game and backup stores.',
    stores: {
      profiles: 'id',
      characterProgress: 'id, profileId, [profileId+itemId]',
      reviewItems: 'id, profileId, [profileId+dueAt]',
      lessonProgress: 'id, profileId, [profileId+status]',
      quizAttempts: 'id, profileId, [profileId+finishedAt]',
      achievements: 'id, profileId',
      gameState: 'id',
      inventory: 'id, profileId',
      companions: 'id, profileId',
      collections: 'id, profileId',
      missionProgress: 'id, profileId, [profileId+date]',
      settings: 'id',
      rewardLedger: 'id, profileId, [profileId+createdAt]',
      backups: '++id, createdAt',
    },
  },
  {
    version: 2,
    description:
      'Adds the activity log (study history, streaks, measured study time) and ' +
      'backfills it from existing quiz attempts; adds new settings fields.',
    stores: {
      activityLog: '++id, profileId, [profileId+date], [profileId+at]',
    },
    upgrade: async (tx) => {
      // Rebuild study history for learners who studied before v2 existed.
      const attempts = (await tx.table('quizAttempts').toArray()) as QuizAttemptRecord[];
      const activity: ActivityRecord[] = attempts.map((a) => ({
        profileId: a.profileId,
        date: toLocalDateKey(a.finishedAt),
        at: a.finishedAt,
        type: a.kind === 'lesson' ? 'lesson' : a.kind === 'revision' ? 'revision' : 'quiz',
        activeMs: a.activeMs,
        count: a.total,
        label: a.kind === 'lesson' ? 'Lesson quiz' : 'Practice quiz',
      }));
      if (activity.length > 0) await tx.table('activityLog').bulkAdd(activity);

      // Settings written by v1 lack fields introduced later; fill defaults.
      await tx
        .table('settings')
        .toCollection()
        .modify((s: Partial<SettingsRecord>) => {
          for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
            const k = key as keyof typeof DEFAULT_SETTINGS;
            if (s[k] === undefined) Object.assign(s, { [k]: value });
          }
        });
    },
  },
  {
    version: 3,
    description:
      'Adds skill progress (grammar, conversations), the flashcard review log and ' +
      'daily sessions; fills new reading, Hard Mode and pet settings with defaults. ' +
      'Existing hiragana and vocabulary progress is untouched.',
    stores: {
      skillProgress: 'id, profileId, [profileId+kind]',
      reviewLog: '++id, profileId, [profileId+at], [profileId+itemId]',
      dailySessions: 'id, profileId, [profileId+date]',
    },
    upgrade: async (tx) => {
      await tx
        .table('settings')
        .toCollection()
        .modify((s: Partial<SettingsRecord>) => {
          for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
            const k = key as keyof typeof DEFAULT_SETTINGS;
            if (s[k] === undefined) Object.assign(s, { [k]: value });
          }
        });
    },
  },
];

export const CURRENT_SCHEMA_VERSION = SCHEMA_VERSIONS[SCHEMA_VERSIONS.length - 1]!.version;

/**
 * Registers schema versions on a Dexie instance. `upTo` exists so tests can
 * create an older database and verify the upgrade path.
 */
export function applySchema(db: Dexie, upTo: number = CURRENT_SCHEMA_VERSION): void {
  for (const v of SCHEMA_VERSIONS) {
    if (v.version > upTo) break;
    const version = db.version(v.version).stores(v.stores);
    if (v.upgrade) version.upgrade(v.upgrade);
  }
}
