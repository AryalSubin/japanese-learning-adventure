/**
 * Persistent record shapes stored in IndexedDB via Dexie.
 *
 * Every learner-owned record carries `profileId`. Composite string IDs
 * (`${profileId}:${...}`) make records deterministic, so re-running an
 * operation updates the same row instead of creating duplicates.
 */
import type { MissionMetric } from './game';
import type { AnswerRecord, QuizKind, RomajiAssist } from './quiz';
import type { Settings } from './settings';
import type { ModuleId } from './curriculum';

export interface ProfileRecord {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

/** Performance statistics for one learning item (character or word). */
export interface CharacterProgressRecord {
  id: string;
  profileId: string;
  itemId: string;
  moduleId: ModuleId;
  correct: number;
  incorrect: number;
  /** Consecutive correct answers (reset on a mistake). */
  streak: number;
  /** Times the item was forgotten after being answered correctly before. */
  lapses: number;
  introducedAt?: number;
  learnedAt?: number;
  lastAnsweredAt?: number;
  traceSessions: number;
  freehandSessions: number;
  writingBest: number;
  /** Writing sessions scoring two stars (70+) or more. Optional for older records. */
  writingGood?: number;
}

/** Leitner-style spaced repetition state for one item. */
export interface ReviewItemRecord {
  id: string;
  profileId: string;
  itemId: string;
  /** Leitner box 0..5 (0 = new or just failed, 5 = mastered). */
  box: number;
  dueAt: number;
  lastReviewedAt?: number;
  reviewCount: number;
  createdAt: number;
}

export type LessonStatus = 'in_progress' | 'completed';

export interface LessonProgressRecord {
  id: string;
  profileId: string;
  lessonId: string;
  chapterId: string;
  moduleId: ModuleId;
  status: LessonStatus;
  attempts: number;
  bestAccuracy: number;
  lastAccuracy: number;
  startedAt: number;
  completedAt?: number;
}

export interface QuizAttemptRecord {
  id: string;
  profileId: string;
  kind: QuizKind;
  lessonId?: string;
  startedAt: number;
  finishedAt: number;
  total: number;
  correct: number;
  accuracy: number;
  activeMs: number;
  romajiAssist: RomajiAssist;
  passed: boolean;
  answers: AnswerRecord[];
}

export interface AchievementRecord {
  id: string;
  profileId: string;
  achievementId: string;
  unlockedAt: number;
}

export interface GameStateRecord {
  /** Same as profileId: one game state per learner. */
  id: string;
  profileId: string;
  xp: number;
  coins: number;
  totalCoinsEarned: number;
  streakCurrent: number;
  streakLongest: number;
  /** Local calendar date (YYYY-MM-DD) of the last meaningful activity. */
  lastActiveDate?: string;
  streakFreezes: number;
  activeCompanionId: string;
  environmentId: string;
  /** Decorations shown in the companion's garden (max 3). */
  decorationIds: string[];
}

export type AcquisitionSource = 'starter' | 'shop' | 'reward';

export interface InventoryRecord {
  id: string;
  profileId: string;
  itemId: string;
  category: 'outfit' | 'accessory' | 'environment' | 'decoration';
  acquiredAt: number;
  source: AcquisitionSource;
}

export interface CompanionRecord {
  id: string;
  profileId: string;
  companionId: string;
  unlockedAt: number;
  source: AcquisitionSource;
  nickname?: string;
  outfitId?: string;
  accessoryId?: string;
  /** Grows with shared learning activity; purely cosmetic. */
  affection: number;
}

export interface CollectionRecord {
  id: string;
  profileId: string;
  collectibleId: string;
  acquiredAt: number;
  source: AcquisitionSource;
}

export interface MissionRecord {
  id: string;
  profileId: string;
  /** Local date the mission belongs to (YYYY-MM-DD). */
  date: string;
  missionId: string;
  metric: MissionMetric;
  target: number;
  progress: number;
  completedAt?: number;
}

export interface SettingsRecord extends Settings {
  /** Same as profileId. */
  id: string;
  profileId: string;
}

export interface RewardLedgerRecord {
  /** `${profileId}:${rewardKey}`: the primary key makes rewards idempotent. */
  id: string;
  profileId: string;
  key: string;
  reason: string;
  xp: number;
  coins: number;
  itemIds: string[];
  createdAt: number;
}

export type ActivityType = 'lesson' | 'quiz' | 'revision' | 'writing' | 'challenge' | 'study' | 'flashcards' | 'reading' | 'grammar' | 'daily';

/** Kinds of skill progress tracked outside the kana/word item model. */
export type SkillKind = 'grammar' | 'conversation' | 'exercise';

/**
 * Progress on a grammar point, conversation or exercise pattern. `id` is
 * `${profileId}:${kind}:${skillId}`.
 */
export interface SkillProgressRecord {
  id: string;
  profileId: string;
  kind: SkillKind;
  skillId: string;
  attempts: number;
  correct: number;
  incorrect: number;
  /** Best score of a finished session (0..1). */
  bestAccuracy: number;
  completedAt?: number;
  lastPracticedAt: number;
  /** Finished in Hard Mode at least once. */
  hardModeCleared?: boolean;
}

export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy';

/** One flashcard review, kept as history (newest last). */
export interface ReviewLogRecord {
  id?: number;
  profileId: string;
  itemId: string;
  at: number;
  /** Flashcard mode the review came from. */
  mode: string;
  grade: ReviewGrade;
  /** Box after the review. */
  box: number;
  responseMs: number;
}

export type DailyStepKind = 'review' | 'new' | 'script' | 'sentence' | 'conversation' | 'pet';

export interface DailyStepState {
  kind: DailyStepKind;
  status: 'todo' | 'done' | 'skipped';
  /** Score of the step when it has one (0..1). */
  score?: number;
  /** What the step points at (lesson id, conversation id, practice mode), fixed for the day. */
  target?: string;
  /** Where the step starts. */
  to?: string;
  title?: string;
  detail?: string;
  minutes?: number;
  optional?: boolean;
}

/** The daily practice session for one local date. `id` is `${profileId}:${date}`. */
export interface DailySessionRecord {
  id: string;
  profileId: string;
  date: string;
  startedAt: number;
  completedAt?: number;
  steps: DailyStepState[];
}

/** Log of meaningful learning activity: drives streaks, history and study time. */
export interface ActivityRecord {
  id?: number;
  profileId: string;
  date: string;
  at: number;
  type: ActivityType;
  /** Measured active time, with idle time capped. */
  activeMs: number;
  /** Count of answered questions or practised characters. */
  count: number;
  label: string;
}

export interface BackupRecord {
  id?: number;
  createdAt: number;
  reason: 'before-import' | 'before-reset' | 'manual';
  appVersion: string;
  schemaVersion: number;
  /** Serialized BackupFile JSON. */
  payload: string;
  sizeBytes: number;
}
