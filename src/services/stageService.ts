import type { AssistMode, Settings } from '../types/settings';

/**
 * Learner stages (pure). Assistance fades as the learner proves they can do
 * without it; it is computed from performance, not from time spent.
 *
 *   1 Comfortable reading  romaji, furigana and translations shown
 *   2 Reduced romaji       romaji on tap; furigana and translations shown
 *   3 Furigana focus       no romaji; furigana only for kanji not yet learned; translations on tap
 *   4 Japanese first       translations only after answering
 *   5 Challenge            Japanese only; Hard Mode recommended
 *
 * Each display setting can still be forced on or off by the learner.
 */
export type Stage = 1 | 2 | 3 | 4 | 5;

export const STAGE_INFO: Record<Stage, { name: string; ja: string; description: string }> = {
  1: { name: 'Comfortable reading', ja: 'はじめ', description: 'Romaji, furigana and translations are all shown.' },
  2: { name: 'Reduced romaji', ja: 'かなよみ', description: 'Romaji hides until you tap. Furigana and translations stay.' },
  3: { name: 'Furigana focus', ja: 'ふりがな', description: 'No romaji. Furigana only on kanji you have not learned. Translations on tap.' },
  4: { name: 'Japanese first', ja: 'にほんご', description: 'Translations appear only after you answer.' },
  5: { name: 'Challenge', ja: 'チャレンジ', description: 'Japanese only, the way native readers see it. Try Hard Mode.' },
};

export interface StageInput {
  basicHiragana: number;
  basicKatakana: number;
  kanjiLearned: number;
  grammarDone: number;
  conversationsDone: number;
  /** Accuracy over recent answers (0..1) or null. */
  accuracy: number | null;
}

export function computeStage(s: StageInput): Stage {
  const acc = s.accuracy ?? 0;
  if (s.basicHiragana < 46) return 1;
  if (s.basicKatakana < 46 || s.grammarDone + s.conversationsDone < 4 || acc < 0.7) return 2;
  if (s.kanjiLearned < 15 || s.conversationsDone < 6 || acc < 0.8) return 3;
  if (s.kanjiLearned < 35 || s.grammarDone < 8 || acc < 0.85) return 4;
  return 5;
}

/** How much help to show while reading. */
export interface Assistance {
  romaji: 'show' | 'tap' | 'hide';
  /** 'unknown' = only over kanji the learner hasn't learned. */
  furigana: 'all' | 'unknown' | 'none';
  translation: 'show' | 'tap' | 'after';
  /** Extra hints (grammar notes, vocab glosses) before answering. */
  hints: boolean;
  /** Spaces between words (beginners) or normal unspaced Japanese. */
  spaced: boolean;
}

export function stageAssistance(stage: Stage): Assistance {
  switch (stage) {
    case 1:
      return { romaji: 'show', furigana: 'all', translation: 'show', hints: true, spaced: true };
    case 2:
      return { romaji: 'tap', furigana: 'all', translation: 'show', hints: true, spaced: true };
    case 3:
      return { romaji: 'hide', furigana: 'unknown', translation: 'tap', hints: true, spaced: true };
    case 4:
      return { romaji: 'hide', furigana: 'unknown', translation: 'after', hints: true, spaced: false };
    case 5:
      return { romaji: 'hide', furigana: 'none', translation: 'after', hints: false, spaced: false };
  }
}

const force = <T extends string>(mode: AssistMode, auto: T, on: T, off: T): T => (mode === 'auto' ? auto : mode === 'on' ? on : off);

/**
 * Final display rules: stage defaults, then the learner's own toggles, then
 * Hard Mode, which hides every aid until an answer is submitted.
 */
export function resolveAssistance(stage: Stage, settings: Pick<Settings, 'readingRomaji' | 'readingFurigana' | 'readingTranslation' | 'hardMode'>): Assistance {
  const base = stageAssistance(stage);
  if (settings.hardMode) return { romaji: 'hide', furigana: 'none', translation: 'after', hints: false, spaced: false };
  return {
    ...base,
    romaji: force(settings.readingRomaji, base.romaji, 'show', 'hide'),
    furigana: force(settings.readingFurigana, base.furigana, 'all', 'none'),
    translation: force(settings.readingTranslation, base.translation, 'show', 'after'),
  };
}
