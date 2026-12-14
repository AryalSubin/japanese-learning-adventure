import { STROKE_DATA, STROKE_VIEWBOX } from '../../../curriculum/hiragana/strokeData.generated';
import type { StrokeTemplate } from '../../../types/writing';

export { STROKE_VIEWBOX };

/** Reference strokes for a single kana, or undefined if no template exists. */
export function getStrokeTemplates(character: string): readonly StrokeTemplate[] | undefined {
  return STROKE_DATA[character];
}

export function hasStrokeTemplates(character: string): boolean {
  return character in STROKE_DATA;
}

/** Characters that have writing templates, in curriculum order. */
export const WRITABLE_CHARACTERS: readonly string[] = Object.keys(STROKE_DATA);
