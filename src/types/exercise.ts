import type { JpMarkup } from './curriculum';

/**
 * Exercise data for grammar lessons and conversations. Japanese is learner
 * markup (see JpMarkup), so furigana, romaji and spacing follow the learner's
 * display settings; "＿" marks a blank in a sentence.
 */
export type ExerciseSkill =
  | 'meaning' // A: understand a sentence
  | 'reply' // B: choose the right reply
  | 'particle' // C: fill in the particle
  | 'word' // D: fill in the missing word
  | 'order' // E: put words in order
  | 'mistake' // F: find the mistake
  | 'comprehension' // G: questions about a conversation
  | 'continue' // H: continue the conversation
  | 'match' // I: match sentences to meanings
  | 'mixed'; // J: mixed challenge

export interface ChoiceOption {
  /** Japanese markup when `ja` is true, otherwise English. */
  text: string;
  /** Why this option is wrong (shown after answering). */
  why?: string;
}

export interface ChoiceExercise {
  kind: 'choice';
  id: string;
  skill: ExerciseSkill;
  /** Instruction in English, e.g. "Choose the best reply". */
  prompt: string;
  /** Japanese shown with the question (may contain ＿). */
  jp?: JpMarkup;
  /** English shown with the question (e.g. the meaning to express). Hidden in Hard Mode when it would give the answer away. */
  en?: string;
  /** Who says `jp`, for conversation context. */
  speaker?: string;
  /** Options are Japanese (true) or English (false). */
  optionsJa: boolean;
  options: readonly ChoiceOption[];
  answer: number;
  explanation: string;
}

export interface OrderExercise {
  kind: 'order';
  id: string;
  skill: 'order';
  prompt: string;
  /** What the sentence should mean. */
  en: string;
  /** Tokens (markup) in the correct order. */
  tokens: readonly JpMarkup[];
  /** Other correct orders, as token-index lists. */
  alternatives?: readonly (readonly number[])[];
  explanation: string;
}

export interface MistakeExercise {
  kind: 'mistake';
  id: string;
  skill: 'mistake';
  prompt: string;
  /** Sentence with exactly one wrong token. */
  jp: JpMarkup;
  /** Index of the wrong token in parseJp(jp). */
  wrongIndex: number;
  /** Correction candidates (markup); `fix` is the right one. */
  options: readonly string[];
  fix: number;
  en: string;
  explanation: string;
}

export interface MatchExercise {
  kind: 'match';
  id: string;
  skill: 'match';
  prompt: string;
  pairs: readonly { jp: JpMarkup; en: string }[];
  explanation?: string;
}

export type Exercise = ChoiceExercise | OrderExercise | MistakeExercise | MatchExercise;

/** A learner's answer to one exercise. */
export type ExerciseAnswer =
  | { kind: 'choice'; choice: number }
  | { kind: 'order'; order: readonly number[] }
  | { kind: 'mistake'; tapped: number; fix: number | null }
  | { kind: 'match'; mapping: readonly number[] };

export interface ExerciseResult {
  exerciseId: string;
  correct: boolean;
  /** For partially gradable exercises (match): share correct. */
  score: number;
}

/** One grammar point: a short lesson followed by practice. */
export interface GrammarPoint {
  id: string;
  title: string;
  /** The pattern in Japanese, e.g. "A は B です". */
  pattern: string;
  summary: string;
  /** Short paragraphs of explanation (plain English; Japanese in 「」 is fine). */
  explanation: readonly string[];
  /** A model sentence split into parts with their role. */
  breakdown: { ja: JpMarkup; en: string; parts: readonly { jp: JpMarkup; role: string }[] };
  examples: readonly { ja: JpMarkup; en: string; note?: string }[];
  tips?: readonly string[];
  exercises: readonly Exercise[];
}
