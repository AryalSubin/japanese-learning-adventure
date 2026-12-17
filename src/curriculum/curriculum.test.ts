import { describe, expect, it } from 'vitest';
import { BASIC_HIRAGANA, DAKUTEN_HIRAGANA, YOON_HIRAGANA } from './hiragana';
import {
  ALL_ITEMS,
  CHAPTERS,
  KANA_ITEMS,
  LESSONS_IN_ORDER,
  WORD_ITEMS,
  getItem,
  lessonTeachingItem,
  lessonOrderIndex,
} from './registry';
import { STROKE_DATA } from './hiragana/strokeData.generated';
import type { ExampleWord } from '../types/curriculum';
import { toHiragana } from '../utils/kana';
import { BASIC_KATAKANA, DAKUTEN_KATAKANA, YOON_KATAKANA, EXTENDED_KATAKANA } from './katakana';

/**
 * Independent reference table (written separately from the curriculum data)
 * used to verify romanisation. Modified Hepburn.
 */
const REFERENCE: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
};
const SMALL_Y: Record<string, string> = { ゃ: 'a', ゅ: 'u', ょ: 'o' };
/** Sounds that only exist in loanwords (written here in hiragana form). */
const EXTENDED: Record<string, string> = {
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', てぃ: 'ti', でぃ: 'di', とぅ: 'tu', どぅ: 'du',
  うぃ: 'wi', うぇ: 'we', うぉ: 'wo', いぇ: 'ye', しぇ: 'she', じぇ: 'je', ちぇ: 'che',
  ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo', ゔ: 'vu', つぁ: 'tsa',
};

/** Strict romanisation candidates (は/へ may be particles). */
function romanizeCandidates(kana: string): string[] {
  let results = [''];
  const chars = [...toHiragana(kana).replace(/[\s。、「」？！・]/g, '')];
  let geminate = false;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;
    if (ch === 'っ') {
      geminate = true;
      continue;
    }
    if (ch === 'ー') {
      // The bar repeats the previous vowel: けーき = kēki.
      results = results.map((r) => (r.endsWith('i') ? r.slice(0, -1) + 'ī' : r + r.slice(-1)));
      continue;
    }
    let options: string[];
    const next = chars[i + 1];
    if (next && EXTENDED[ch + next]) {
      options = [EXTENDED[ch + next]!];
      i++;
    } else if (EXTENDED[ch]) {
      options = [EXTENDED[ch]!];
    } else if (next && SMALL_Y[next]) {
      const base = REFERENCE[ch];
      if (!base) throw new Error(`No reference for ${ch}`);
      const stem = base === 'shi' ? 'sh' : base === 'chi' ? 'ch' : base === 'ji' ? 'j' : base.slice(0, -1) + 'y';
      options = [stem + SMALL_Y[next]];
      i++;
    } else if (ch === 'は') options = ['ha', 'wa'];
    else if (ch === 'へ') options = ['he', 'e'];
    else {
      const r = REFERENCE[ch];
      if (!r) throw new Error(`No reference for ${ch} in ${kana}`);
      options = [r];
    }
    if (geminate) {
      options = options.map((o) => (o.startsWith('ch') ? 't' + o : o[0] + o));
      geminate = false;
    }
    results = results.flatMap((r) => options.map((o) => r + o));
  }
  return results;
}

const collapseLong = (s: string) =>
  s.replace(/ou/g, 'ō').replace(/oo/g, 'ō').replace(/aa/g, 'ā').replace(/uu/g, 'ū').replace(/ee/g, 'ē');
const normalizeExpected = (s: string) => s.toLowerCase().replace(/[\s'.,?!"]/g, '');

function expectReading(kana: string, romaji: string) {
  const expected = normalizeExpected(romaji);
  const candidates = romanizeCandidates(kana).map(collapseLong);
  expect(candidates, `${kana} should read as ${romaji}`).toContain(expected);
}

describe('curriculum content', () => {
  it('contains all 46 basic, 25 voiced and 33 yōon hiragana', () => {
    expect(BASIC_HIRAGANA).toHaveLength(46);
    expect(DAKUTEN_HIRAGANA).toHaveLength(25);
    expect(YOON_HIRAGANA).toHaveLength(33);
    expect(new Set(BASIC_HIRAGANA.map((k) => k.kana)).size).toBe(46);
  });

  it('contains all 46 basic, 25 voiced and 33 yōon katakana, each matching its hiragana', () => {
    expect(BASIC_KATAKANA).toHaveLength(46);
    expect(DAKUTEN_KATAKANA).toHaveLength(25);
    expect(YOON_KATAKANA).toHaveLength(33);
    expect(EXTENDED_KATAKANA.length).toBeGreaterThanOrEqual(10);
    for (const k of [...BASIC_KATAKANA, ...DAKUTEN_KATAKANA, ...YOON_KATAKANA]) {
      const hira = KANA_ITEMS.find((h) => h.moduleId === 'hiragana' && h.kana === toHiragana(k.kana));
      expect(hira, k.kana).toBeDefined();
      expect(k.romaji, k.kana).toBe(hira!.romaji);
    }
  });

  it('romanises every kana item correctly (modified Hepburn)', () => {
    for (const item of KANA_ITEMS) {
      if (item.group === 'yoon' || item.group === 'extended') expectReading(item.kana, item.romaji);
      else expect(item.romaji, item.kana).toBe(REFERENCE[toHiragana(item.kana)]);
    }
  });

  it('romanises every example word and vocabulary item consistently', () => {
    const examples: ExampleWord[] = KANA_ITEMS.flatMap((k) => k.examples);
    for (const ex of examples) expectReading(ex.kana, ex.romaji);
    for (const w of WORD_ITEMS) {
      if (w.id.startsWith('punct-')) continue;
      expectReading(w.kana, w.romaji);
    }
  });

  it('gives every basic character a mnemonic', () => {
    for (const k of BASIC_HIRAGANA) {
      expect(k.mnemonic?.story, k.kana).toBeTruthy();
      expect(k.mnemonic?.shape, k.kana).toBeTruthy();
    }
  });

  it('only uses already-taught characters in example words (unless explained by a note)', () => {
    for (const item of KANA_ITEMS) {
      const lesson = lessonTeachingItem(item.id);
      expect(lesson, `${item.kana} is taught in a lesson`).toBeDefined();
      const upTo = lessonOrderIndex(lesson!.id);
      const known = new Set<string>();
      // Only lessons of the same script count as taught before this one.
      for (const l of LESSONS_IN_ORDER.slice(0, upTo + 1).filter((l) => l.moduleId === item.moduleId)) {
        for (const id of l.itemIds) {
          const it = getItem(id);
          if (it?.kind === 'kana') for (const ch of it.kana) known.add(ch);
        }
      }
      for (const ex of item.examples) {
        if (ex.note) continue;
        for (const ch of ex.kana.replace(/\s/g, '')) {
          expect(known.has(ch), `${ex.kana} (example for ${item.kana}) uses untaught ${ch}`).toBe(true);
        }
      }
    }
  });

  it('references only existing items from lessons, and every lesson belongs to a chapter', () => {
    for (const lesson of LESSONS_IN_ORDER) {
      for (const id of lesson.itemIds) expect(getItem(id), `${lesson.id} → ${id}`).toBeDefined();
      expect(CHAPTERS.some((c) => c.lessonIds.includes(lesson.id))).toBe(true);
    }
    const orders = CHAPTERS.map((c) => c.order);
    expect(new Set(orders).size).toBe(orders.length);
    // Existing hiragana and vocabulary chapters keep their places.
    expect(CHAPTERS.filter((c) => c.moduleId === 'hiragana' || c.moduleId === 'vocabulary').map((c) => c.order)).toEqual([1, 2, 3, 4, 5]);
  });

  it('has reading distractors that differ from the correct reading', () => {
    for (const w of WORD_ITEMS) {
      for (const d of w.readingDistractors ?? []) expect(d, w.kana).not.toBe(w.romaji);
    }
  });

  it('has stroke data for every single-character kana item', () => {
    for (const k of KANA_ITEMS) {
      if ([...k.kana].length !== 1 || k.kana === 'ヴ') continue;
      expect(STROKE_DATA[k.kana], k.kana).toBeDefined();
    }
    // Dakuten add exactly two strokes and handakuten one, to their base.
    for (const k of DAKUTEN_HIRAGANA) {
      const base = ALL_ITEMS.find((i) => i.id === k.baseId)!;
      const extra = k.group === 'handakuten' ? 1 : 2;
      expect(STROKE_DATA[k.kana]!.length, k.kana).toBe(STROKE_DATA[base.kana]!.length + extra);
    }
  });
});
