import type { Exercise } from '../types/exercise';
import { hasKanji } from '../utils/kana';
import { jpRomaji, parseJp, rubySegments } from '../utils/furigana';

/**
 * Problems in a piece of learner markup: kanji without a reading, readings
 * that don't line up with the kana around the kanji, romaji that would leak
 * kana. Used by content tests.
 */
export function markupProblems(markup: string, owner: string): string[] {
  const errors: string[] = [];
  for (const t of parseJp(markup)) {
    if (!hasKanji(t.surface)) continue;
    if (t.reading === t.surface) errors.push(`${owner}: ${t.surface} needs a reading`);
    else if (hasKanji(t.reading)) errors.push(`${owner}: reading of ${t.surface} has kanji`);
    else if (/[\u3040-\u30ff]/.test(t.surface) && rubySegments(t.surface, t.reading).length === 1)
      errors.push(`${owner}: reading ${t.reading} does not line up with ${t.surface}`);
  }
  const romaji = jpRomaji(markup.replace(/＿/g, ''));
  if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(romaji)) errors.push(`${owner}: romaji "${romaji}" still has Japanese`);
  return errors;
}

/** All Japanese markup inside an exercise. */
export function exerciseMarkup(ex: Exercise): string[] {
  switch (ex.kind) {
    case 'choice':
      return [...(ex.jp ? [ex.jp] : []), ...(ex.optionsJa ? ex.options.map((o) => o.text) : [])];
    case 'order':
      return [...ex.tokens];
    case 'mistake':
      return [ex.jp, ...ex.options];
    case 'match':
      return ex.pairs.map((p) => p.jp);
  }
}
