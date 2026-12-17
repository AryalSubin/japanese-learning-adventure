import type { ModuleId } from '../types/curriculum';

/** Learning tracks in the order they are shown. */
export const TRACK_ORDER: readonly ModuleId[] = ['hiragana', 'katakana', 'vocabulary', 'kanji', 'grammar'];

/** Track names in kana the learner can read early on. */
export const TRACK_JA: Record<ModuleId, string> = { hiragana: 'ひらがな', katakana: 'カタカナ', vocabulary: 'ことば', kanji: 'かんじ', grammar: 'ぶんぽう' };
