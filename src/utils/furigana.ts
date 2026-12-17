import type { JpMarkup } from '../types/curriculum';
import { hasKanji, isKana, isKanji, kanaToRomaji, toHiragana } from './kana';

/**
 * Parser for the learner markup used by all sentences, dialogues and examples
 * (see `JpMarkup`). It yields tokens that renderers turn into ruby
 * (furigana), romaji, plain text or text for speech.
 */

export type JpTokenKind = 'word' | 'particle' | 'punct';

export interface JpToken {
  /** As written (may contain kanji). */
  surface: string;
  /** Reading in kana (equals surface for kana-only tokens). */
  reading: string;
  kind: JpTokenKind;
  /** Explicit romanisation from the markup, if any. */
  romaji?: string;
}

export interface RubySegment {
  text: string;
  /** Furigana for this segment (kanji runs only). */
  rt?: string;
}

/** Standalone tokens read as grammatical particles. */
export const PARTICLES = new Set(['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も', 'の', 'や', 'か', 'ね', 'よ', 'から', 'まで', 'より', 'けど', 'な', 'わ', 'ぞ', 'って']);
const PUNCT_RE = /^[。、？！「」『』…・（）：～〜!?.,]+$/;

const cache = new Map<string, JpToken[]>();

export function parseJp(markup: JpMarkup): JpToken[] {
  const hit = cache.get(markup);
  if (hit) return hit;
  const tokens: JpToken[] = [];
  for (const raw of markup.trim().split(/\s+/)) {
    if (!raw) continue;
    let rest = raw;
    let romaji: string | undefined;
    const eq = rest.indexOf('=');
    if (eq > 0) {
      romaji = rest.slice(eq + 1);
      rest = rest.slice(0, eq);
    }
    const bar = rest.indexOf('|');
    const surface = bar > 0 ? rest.slice(0, bar) : rest;
    const reading = bar > 0 ? rest.slice(bar + 1) : rest;
    const kind: JpTokenKind = PUNCT_RE.test(surface) ? 'punct' : bar < 0 && PARTICLES.has(surface) ? 'particle' : 'word';
    tokens.push({ surface, reading, kind, ...(romaji ? { romaji } : {}) });
  }
  cache.set(markup, tokens);
  return tokens;
}

/**
 * Splits a token into ruby segments so furigana sits only over kanji:
 * 食べます|たべます → 食(た) べます; お茶|おちゃ → お 茶(ちゃ).
 * Falls back to one segment over the whole token when alignment fails.
 */
export function rubySegments(surface: string, reading: string): RubySegment[] {
  if (!hasKanji(surface)) return [{ text: surface }];
  const runs: { text: string; kanji: boolean }[] = [];
  for (const ch of surface) {
    const kanji = isKanji(ch);
    const last = runs[runs.length - 1];
    if (last && last.kanji === kanji) last.text += ch;
    else runs.push({ text: ch, kanji });
  }
  const pattern = runs
    .map((r) => (r.kanji ? '(.+?)' : `(${escapeRe(toHiragana(r.text))})`))
    .join('');
  const m = new RegExp(`^${pattern}$`).exec(toHiragana(reading));
  if (!m) return [{ text: surface, rt: reading }];
  return runs.map((r, i) => (r.kanji ? { text: r.text, rt: m[i + 1]! } : { text: r.text }));
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Romanisation of one token. */
export function tokenRomaji(t: JpToken): string {
  if (t.romaji) return t.romaji;
  return kanaToRomaji(t.reading, { particle: t.kind === 'particle' });
}

/** Romanisation of a whole sentence: words spaced, punctuation attached. */
export function jpRomaji(markup: JpMarkup): string {
  let out = '';
  let afterOpenQuote = false;
  for (const t of parseJp(markup)) {
    if (t.kind === 'punct') {
      if (t.surface === '「' || t.surface === '『') {
        out += (out ? ' ' : '') + '"';
        afterOpenQuote = true;
      } else if (t.surface === '」' || t.surface === '』') out += '"';
      else out += tokenRomaji(t).trim();
      continue;
    }
    out += (out && !afterOpenQuote ? ' ' : '') + tokenRomaji(t);
    afterOpenQuote = false;
  }
  return out.replace(/\s+/g, ' ').trim();
}

/** The sentence as normally written (no spaces). */
export function jpPlain(markup: JpMarkup): string {
  return parseJp(markup).map((t) => t.surface).join('');
}

/** The sentence entirely in kana (useful for speech and for readable-checks). */
export function jpReading(markup: JpMarkup): string {
  return parseJp(markup).map((t) => t.reading).join('');
}

/** Every kanji used in the sentence. */
export function jpKanji(markup: JpMarkup): string[] {
  return [...new Set(parseJp(markup).flatMap((t) => [...t.surface].filter(isKanji)))];
}

/** Kana characters used in the readings of the non-kanji parts (for readability checks). */
export function jpKanaUnits(markup: JpMarkup): string[] {
  return parseJp(markup)
    .filter((t) => t.kind !== 'punct')
    .flatMap((t) => [...t.surface].filter(isKana));
}
