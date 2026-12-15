import type { WordItem } from '../../types/curriculum';
import { NATURE_WORD_ROWS } from './natureWords.generated';

/**
 * Words from "Hiragana by the Nature Method". Every word uses only kana the
 * book had introduced by that page, so each unlocks in practice the moment its
 * last kana is learned (see `readableWords`). No lesson is needed: the learner
 * meets the word, in context, as soon as they can read it.
 */
export const BOOK_WORDS: readonly WordItem[] = NATURE_WORD_ROWS.map((r) => ({
  kind: 'word',
  moduleId: 'vocabulary',
  id: r.id,
  kana: r.kana,
  romaji: r.romaji,
  meaning: r.meaning,
  category: 'things',
  ...(r.loanword ? { loanword: true } : {}),
}));
