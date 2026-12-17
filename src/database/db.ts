import { Dexie, type Table } from 'dexie';
import type {
  AchievementRecord,
  ActivityRecord,
  BackupRecord,
  CharacterProgressRecord,
  CollectionRecord,
  CompanionRecord,
  GameStateRecord,
  InventoryRecord,
  LessonProgressRecord,
  MissionRecord,
  ProfileRecord,
  QuizAttemptRecord,
  ReviewItemRecord,
  RewardLedgerRecord,
  SettingsRecord,
  SkillProgressRecord,
  ReviewLogRecord,
  DailySessionRecord,
} from '../types/db';
import { applySchema } from './migrations';

export const DATABASE_NAME = 'JapaneseLearningDB';

export class JapaneseLearningDB extends Dexie {
  profiles!: Table<ProfileRecord, string>;
  characterProgress!: Table<CharacterProgressRecord, string>;
  reviewItems!: Table<ReviewItemRecord, string>;
  lessonProgress!: Table<LessonProgressRecord, string>;
  quizAttempts!: Table<QuizAttemptRecord, string>;
  achievements!: Table<AchievementRecord, string>;
  gameState!: Table<GameStateRecord, string>;
  inventory!: Table<InventoryRecord, string>;
  companions!: Table<CompanionRecord, string>;
  collections!: Table<CollectionRecord, string>;
  missionProgress!: Table<MissionRecord, string>;
  settings!: Table<SettingsRecord, string>;
  rewardLedger!: Table<RewardLedgerRecord, string>;
  activityLog!: Table<ActivityRecord, number>;
  skillProgress!: Table<SkillProgressRecord, string>;
  reviewLog!: Table<ReviewLogRecord, number>;
  dailySessions!: Table<DailySessionRecord, string>;
  backups!: Table<BackupRecord, number>;

  constructor(name: string = DATABASE_NAME) {
    super(name);
    applySchema(this);
  }
}

export const db = new JapaneseLearningDB();

/** Tables holding learner data, in export/import order. `backups` is deliberately excluded. */
export const PROFILE_TABLES = [
  'profiles',
  'settings',
  'gameState',
  'characterProgress',
  'reviewItems',
  'lessonProgress',
  'quizAttempts',
  'achievements',
  'inventory',
  'companions',
  'collections',
  'missionProgress',
  'rewardLedger',
  'activityLog',
  'skillProgress',
  'reviewLog',
  'dailySessions',
] as const satisfies readonly (keyof JapaneseLearningDB)[];

export type ProfileTableName = (typeof PROFILE_TABLES)[number];

export function profileTables(database: JapaneseLearningDB = db) {
  return PROFILE_TABLES.map((name) => database[name]);
}
