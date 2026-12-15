/**
 * Curriculum domain types. Curriculum content is static data shipped with the
 * app (never stored in IndexedDB). Learner progress refers to it only by ID.
 */

export type ModuleId = 'hiragana' | 'vocabulary';

export type KanaGroup = 'basic' | 'dakuten' | 'handakuten' | 'yoon' | 'small';

export interface ExampleWord {
  /** Word written in hiragana. */
  kana: string;
  /** Modified Hepburn romanisation. */
  romaji: string;
  meaning: string;
  /** Optional clarification, e.g. a long vowel taught in a later chapter. */
  note?: string;
}

export interface Mnemonic {
  /** Short memory story linking the shape and the sound. Invented, not historical. */
  story: string;
  /** Emoji used as a lightweight illustration (rendered with the system emoji font). */
  emoji: string;
  /** What to look for in the shape, and how to tell it apart from similar characters. */
  shape: string;
}

interface BaseItem {
  /** Stable identifier used by all progress records, e.g. "hira-ka" or "word-neko". */
  id: string;
  moduleId: ModuleId;
  kana: string;
  romaji: string;
  /** Text handed to speech synthesis; defaults to `kana`. */
  speech?: string;
}

export interface KanaItem extends BaseItem {
  kind: 'kana';
  group: KanaGroup;
  /** Gojūon row key, e.g. "a", "k", "ky". */
  row: string;
  /** Pronunciation guidance in plain English. */
  pronunciation: string;
  mnemonic?: Mnemonic;
  examples: readonly ExampleWord[];
  /** IDs of characters that are often confused with this one. */
  confusables?: readonly string[];
  /** Base character for dakuten/handakuten/yōon items, e.g. "hira-ka" for が. */
  baseId?: string;
}

export type WordCategory =
  | 'animals'
  | 'nature'
  | 'body'
  | 'people'
  | 'food'
  | 'things'
  | 'places'
  | 'greeting'
  | 'sentence'
  | 'rule-practice';

export interface WordItem extends BaseItem {
  kind: 'word';
  meaning: string;
  category: WordCategory;
  /** Extra teaching note (pitch, particles, special readings, etc.). */
  note?: string;
  /**
   * Hand-picked wrong readings that target a specific rule (e.g. "kite" for
   * きって). Used as distractors in reading questions before generic ones.
   */
  readingDistractors?: readonly string[];
  /** Question types this item supports; defaults depend on the category. */
  questionTypes?: readonly ('reading' | 'word-to-meaning' | 'meaning-to-word' | 'decode' | 'listen')[];
  /** Loanword (★ in the book): English borrowed it from Japanese or vice versa. */
  loanword?: boolean;
}

export type LearningItem = KanaItem | WordItem;

export type LessonType = 'kana' | 'rule' | 'vocab' | 'reading' | 'review';

export interface RuleSection {
  heading: string;
  body: string;
  examples: readonly ExampleWord[];
}

export interface Lesson {
  id: string;
  moduleId: ModuleId;
  chapterId: string;
  title: string;
  /** Short line shown on lesson cards. */
  summary: string;
  type: LessonType;
  /** Items taught (kana/vocab) or practised (rule/review) in this lesson. */
  itemIds: readonly string[];
  /** Teaching content for rule lessons. */
  rules?: readonly RuleSection[];
  /** Short teaching introduction shown before the first item. */
  intro?: string;
}

export type RegionTheme = 'village' | 'forest' | 'temple' | 'mountain' | 'city';

export interface ChapterReward {
  xp: number;
  coins: number;
  /** Shop/collectible item IDs granted on completion. */
  itemIds: readonly string[];
}

export interface Chapter {
  id: string;
  order: number;
  moduleId: ModuleId;
  title: string;
  region: string;
  regionJa: string;
  theme: RegionTheme;
  description: string;
  lessonIds: readonly string[];
  reward: ChapterReward;
}

export interface QuizModuleConfig {
  /** Questions in a lesson's final quiz. */
  lessonQuestionCount: number;
  /** Accuracy required to pass a lesson quiz (0..1). */
  passThreshold: number;
  /** Fraction of a lesson quiz drawn from previously learned items. */
  reviewMixRatio: number;
}

export interface RevisionModuleConfig {
  /** Maximum items in an automatically generated revision session. */
  sessionSize: number;
}

export interface CurriculumModule {
  id: ModuleId;
  title: string;
  description: string;
  items: readonly LearningItem[];
  lessons: readonly Lesson[];
  chapters: readonly Chapter[];
  quiz: QuizModuleConfig;
  revision: RevisionModuleConfig;
  /** Module IDs whose chapters must be completed before this module unlocks. */
  requires: readonly ModuleId[];
}
