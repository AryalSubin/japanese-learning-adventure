/**
 * Curriculum domain types. Curriculum content is static data shipped with the
 * app (never stored in IndexedDB). Learner progress refers to it only by ID.
 */

export type ModuleId = 'hiragana' | 'vocabulary' | 'katakana' | 'kanji' | 'grammar';

export type KanaGroup = 'basic' | 'dakuten' | 'handakuten' | 'yoon' | 'small' | 'extended';

/**
 * Japanese text in learner markup. Tokens are separated by single spaces;
 * `漢字|かんじ` attaches a reading (shown as furigana), `=romaji` overrides the
 * automatic romanisation, and a bare particle (は, を, に…) is recognised as
 * one. Example: "私|わたし は 学生|がくせい です 。"
 */
export type JpMarkup = string;

/** A sentence with its natural English meaning. */
export interface ExampleSentence {
  ja: JpMarkup;
  en: string;
}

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
  | 'rule-practice'
  | 'family'
  | 'numbers'
  | 'colors'
  | 'transport'
  | 'school'
  | 'work'
  | 'shopping'
  | 'daily'
  | 'time'
  | 'weather'
  | 'emotions'
  | 'hobbies'
  | 'technology'
  | 'travel'
  | 'loanword';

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
  /**
   * The natural written form when it differs from `kana`, e.g. 犬 for いぬ.
   * `kana` always holds the reading. Words normally written in kana have none.
   */
  written?: string;
  /** A natural example sentence using the word. */
  example?: ExampleSentence;
  /** Learner stage (1–5) at which the word is usually met. */
  stage?: number;
}

/** One reading of a kanji. `okurigana` marks kana that follow the kanji in words (大きい). */
export interface KanjiReading {
  kana: string;
  okurigana?: string;
  /** Short gloss for this reading in context. */
  note?: string;
}

export interface KanjiComponent {
  /** The component character as KanjiVG names it, e.g. 木 or 亻. */
  element: string;
  meaning: string;
}

/** Real, widely accepted origin of a character (never an invented story). */
export interface KanjiOrigin {
  type: 'pictograph' | 'indicator' | 'compound' | 'phono-semantic';
  note: string;
}

export interface KanjiItem extends BaseItem {
  kind: 'kanji';
  /** Main English meaning(s), most common first. */
  meaning: string;
  /** On'yomi (Chinese-derived readings), written in katakana by convention. */
  onyomi: readonly KanjiReading[];
  /** Kun'yomi (native Japanese readings), written in hiragana. */
  kunyomi: readonly KanjiReading[];
  strokeCount: number;
  components: readonly KanjiComponent[];
  /** A memory aid. Shown as a mnemonic, never as history. */
  mnemonic: string;
  origin?: KanjiOrigin;
  /** How readings change in the words taught with this kanji. */
  readingNote?: string;
  /** Vocabulary items (word IDs) that use this kanji. */
  wordIds: readonly string[];
  examples: readonly ExampleSentence[];
  /** Kanji that look similar, by character. */
  lookalikes?: readonly string[];
}

export type LearningItem = KanaItem | WordItem | KanjiItem;

export type LessonType = 'kana' | 'rule' | 'vocab' | 'reading' | 'review' | 'kanji' | 'grammar';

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
  /** Grammar lessons: the grammar point taught (see curriculum/grammar). */
  grammarId?: string;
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
  /**
   * Chapters that must be complete before this module's first chapter opens.
   * Chapters inside a module open one after another; separate modules (tracks)
   * progress independently.
   */
  unlockAfter?: readonly string[];
  /** Short name used for the track on the Learn page. */
  trackLabel?: string;
}
