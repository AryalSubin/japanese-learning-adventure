import type { PracticeMode, QuestionType, QuizKind } from './quiz';
import type { WritingMode } from './writing';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type CatalogCategory =
  | 'companion'
  | 'outfit'
  | 'accessory'
  | 'environment'
  | 'decoration'
  | 'collectible';

/** How a catalog item can be obtained. Items never gate learning content. */
export type UnlockCondition =
  | { type: 'starter' }
  | { type: 'shop' }
  | { type: 'achievement'; achievementId: string }
  | { type: 'chapter'; chapterId: string }
  | { type: 'map'; chapterId: string; afterLessonId: string };

export interface CatalogItem {
  id: string;
  name: string;
  category: CatalogCategory;
  rarity: Rarity;
  description: string;
  /** Coin price when sold in the shop. */
  price?: number;
  /** All ways to obtain the item (shop and/or an earned unlock). */
  unlocks: readonly UnlockCondition[];
}

export type EarSpec = 'none' | 'pointy' | 'round' | 'cat' | 'long' | 'horns';
export type TailSpec = 'none' | 'fluffy' | 'round' | 'thin' | 'fin';
export type MarkingSpec = 'none' | 'mask' | 'spots' | 'leaf' | 'scales' | 'blush';

/** Data-driven companion definition; the renderer composes SVG parts from it. */
export interface CompanionDefinition extends CatalogItem {
  category: 'companion';
  species: string;
  palette: {
    body: string;
    belly: string;
    accent: string;
    outline: string;
  };
  ears: EarSpec;
  tail: TailSpec;
  marking: MarkingSpec;
  /** Short lines the companion says in reactions. */
  lines: {
    greet: readonly string[];
    correct: readonly string[];
    incorrect: readonly string[];
    levelUp: readonly string[];
  };
}

/** Domain events emitted by learning services and consumed by game services. */
export type LearningEvent =
  | { type: 'item_introduced'; itemId: string }
  | { type: 'item_learned'; itemId: string }
  | {
      type: 'question_answered';
      itemId: string;
      correct: boolean;
      questionType: QuestionType;
      romajiFree: boolean;
      quizKind: QuizKind;
    }
  | { type: 'lesson_completed'; lessonId: string; accuracy: number; firstTime: boolean }
  | { type: 'quiz_completed'; kind: QuizKind; accuracy: number; total: number; correct: number }
  | { type: 'revision_completed'; count: number }
  | { type: 'writing_completed'; itemId: string; mode: WritingMode; score: number }
  | { type: 'challenge_completed'; mode: PracticeMode; score: number; accuracy: number };

/** A single idempotent reward. `key` uniquely identifies the earning event. */
export interface RewardGrant {
  key: string;
  reason: string;
  xp: number;
  coins: number;
  itemIds?: readonly string[];
  streakFreezes?: number;
}

/** What the learner earned in one operation; drives celebrations in the UI. */
export interface RewardSummary {
  xp: number;
  coins: number;
  levelBefore: number;
  levelAfter: number;
  achievementIds: string[];
  missionIds: string[];
  itemIds: string[];
  chapterIds: string[];
  reasons: string[];
}

export interface AchievementStats {
  itemsLearned: number;
  kanaLearned: number;
  basicKanaLearned: number;
  lessonsCompleted: number;
  completedLessonIds: ReadonlySet<string>;
  completedChapterIds: ReadonlySet<string>;
  perfectQuizzes: number;
  streakLongest: number;
  masteredItems: number;
  writingSessions: number;
  goodWritingSessions: number;
  readingAnswersCorrect: number;
  collectiblesOwned: number;
  missionsCompleted: number;
  bestSpeedScore: number;
  level: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  reward: { xp: number; coins: number; itemIds?: readonly string[] };
  /** Returns [current, target] so locked achievements can show progress. */
  progress: (stats: AchievementStats) => readonly [number, number];
}

export type MissionMetric =
  | 'items_learned'
  | 'lessons_completed'
  | 'questions_correct'
  | 'romaji_free_correct'
  | 'revision_sessions'
  | 'reading_correct'
  | 'trace_sessions'
  | 'freehand_sessions'
  | 'challenges';

export interface MissionDefinition {
  id: string;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  reward: { xp: number; coins: number };
  /** Which learner stage this mission suits. */
  tier: 'beginner' | 'intermediate' | 'writing';
}
