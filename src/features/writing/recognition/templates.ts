import { STROKE_DATA, STROKE_VIEWBOX } from '../../../curriculum/hiragana/strokeData.generated';
import { KANJI_STROKE_DATA } from '../../../curriculum/kanji/strokeData.generated';
import type { StrokeTemplate } from '../../../types/writing';

export { STROKE_VIEWBOX };

/** Reference strokes for a single kana, or undefined if no template exists. */
export function getStrokeTemplates(character: string): readonly StrokeTemplate[] | undefined {
  return STROKE_DATA[character] ?? KANJI_STROKE_DATA[character]?.strokes;
}

export function hasStrokeTemplates(character: string): boolean {
  return character in STROKE_DATA || character in KANJI_STROKE_DATA;
}

/** KanjiVG component groups of a kanji (stroke indexes per component). */
export function getKanjiComponents(character: string) {
  return KANJI_STROKE_DATA[character]?.components ?? [];
}

/** Characters that have writing templates, in curriculum order. */
export const WRITABLE_CHARACTERS: readonly string[] = [...Object.keys(STROKE_DATA), ...Object.keys(KANJI_STROKE_DATA)];
