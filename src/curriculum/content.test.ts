import { describe, expect, it } from 'vitest';
import { ALL_ITEMS, CHAPTERS, KANJI_ITEMS, LESSONS_IN_ORDER, MODULES, WORD_ITEMS, getItem } from './registry';
import { KANJI_STROKE_DATA } from './kanji/strokeData.generated';
import { STROKE_DATA } from './hiragana/strokeData.generated';
import { WORD_PATCHES } from './vocabulary/patches';
import { hasKanji, isHiragana, isKanji, isKatakana, toHiragana } from '../utils/kana';
import { parseJp } from '../utils/furigana';
import type { ExampleSentence } from '../types/curriculum';

/** Standard stroke counts, written independently of KanjiVG. */
const STROKES: Record<string, number> = {
  日: 4, 月: 4, 人: 2, 山: 3, 川: 3, 火: 4, 水: 4, 木: 4, 金: 8, 土: 3,
  一: 1, 二: 2, 三: 3, 四: 5, 五: 4, 六: 4, 七: 2, 八: 2, 九: 2, 十: 2,
  大: 3, 小: 3, 中: 4, 上: 3, 下: 3, 本: 5, 学: 8, 校: 10, 生: 5, 先: 6,
  犬: 4, 猫: 11, 鳥: 11, 魚: 11, 馬: 10, 時: 10, 分: 4, 年: 6, 今: 4, 何: 7,
  私: 7, 友: 4, 名: 6, 口: 3, 目: 5, 食: 9, 飲: 12, 見: 7, 行: 6, 来: 7,
};

/** Every example sentence in the curriculum. */
function allExamples(): { owner: string; ex: ExampleSentence }[] {
  const out: { owner: string; ex: ExampleSentence }[] = [];
  for (const item of ALL_ITEMS) {
    if (item.kind === 'word' && item.example) out.push({ owner: item.id, ex: item.example });
    if (item.kind === 'kanji') for (const ex of item.examples) out.push({ owner: item.id, ex });
  }
  return out;
}

describe('kanji content', () => {
  it('teaches 50 kanji including the core beginner set', () => {
    expect(KANJI_ITEMS).toHaveLength(50);
    for (const ch of '日月人山川水火木大小中上下本学校生時年犬猫') {
      expect(KANJI_ITEMS.some((k) => k.kana === ch), ch).toBe(true);
    }
  });

  it('has KanjiVG stroke data matching standard stroke counts', () => {
    for (const k of KANJI_ITEMS) {
      expect(KANJI_STROKE_DATA[k.kana], k.kana).toBeDefined();
      expect(k.strokeCount, k.kana).toBe(STROKES[k.kana]);
    }
  });

  it('writes on’yomi in katakana and kun’yomi in hiragana', () => {
    for (const k of KANJI_ITEMS) {
      expect(k.onyomi.length + k.kunyomi.length, k.kana).toBeGreaterThan(0);
      for (const r of k.onyomi) expect([...r.kana].every(isKatakana), `${k.kana} on ${r.kana}`).toBe(true);
      for (const r of k.kunyomi) expect([...r.kana + (r.okurigana ?? '')].every(isHiragana), `${k.kana} kun ${r.kana}`).toBe(true);
      expect(k.meaning).toBeTruthy();
      expect(k.mnemonic).toBeTruthy();
      expect(k.components.length, k.kana).toBeGreaterThan(0);
      expect(k.examples.length, k.kana).toBeGreaterThan(0);
    }
  });

  it('links each kanji to real words that contain it', () => {
    for (const k of KANJI_ITEMS) {
      expect(k.wordIds.length, `${k.kana} has words`).toBeGreaterThan(0);
      for (const id of k.wordIds) {
        const w = getItem(id);
        expect(w?.kind === 'word' && w.written?.includes(k.kana), `${k.kana} → ${id}`).toBe(true);
      }
    }
  });
});

describe('vocabulary content', () => {
  it('only patches words that exist', () => {
    for (const id of Object.keys(WORD_PATCHES)) expect(getItem(id), id).toBeDefined();
  });

  it('keeps written forms consistent with their kana', () => {
    // Every kana in the written form must appear in the reading (kanji may stand for anything).
    for (const w of WORD_ITEMS) {
      if (!w.written) continue;
      const pattern = [...w.written]
        .map((ch) => (isKanji(ch) || ch === '々' ? '.+' : ch === 'ー' ? '.' : toHiragana(ch).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
        .join('');
      const reading = toHiragana(w.kana);
      const re = new RegExp(`^${pattern}$`, 'u');
      const kanaOnlyWritten = !hasKanji(w.written);
      // Pure-kana written forms (e.g. katakana spelling of a loanword) must read exactly like the kana,
      // allowing ー to stand for a long vowel written out in hiragana.
      if (kanaOnlyWritten) {
        const longs = (s: string) => s.replace(/ー/g, '');
        const stripLong = (s: string) => s.replace(/([あいうえお])\1/g, '$1').replace(/(?<=[おこそとのほもよろごぞどぼぽょ])う/g, '').replace(/(?<=[えけせてねへめれげぜでべぺ])い/g, '');
        expect(
          re.test(reading) || stripLong(reading) === longs(toHiragana(w.written)) || longs(toHiragana(w.written)).replace(/([あいうえお])/g, '$1') === stripLong(reading),
          `${w.id}: ${w.written} vs ${w.kana}`,
        ).toBe(true);
      } else {
        expect(re.test(reading), `${w.id}: ${w.written} vs ${w.kana}`).toBe(true);
      }
    }
  });

  it('never shows two different words with the same spelling in one quiz', () => {
    const seen = new Map<string, string>();
    for (const w of WORD_ITEMS) {
      if (w.category === 'rule-practice' || w.category === 'sentence' || w.id.startsWith('punct-')) continue;
      const key = `${w.kana}|${w.written ?? ''}`;
      const prev = seen.get(key);
      if (prev && getItem(prev)?.kind === 'word') {
        const a = getItem(prev)!;
        // Same spelling is only allowed for the same meaning (duplicates across book and new lists).
        expect(a.kind === 'word' && a.meaning === w.meaning, `${prev} and ${w.id} share ${key}`).toBe(true);
      }
      seen.set(key, w.id);
    }
  });
});

describe('sentence markup', () => {
  it('gives every kanji in an example a reading, and keeps readings in kana', () => {
    for (const { owner, ex } of allExamples()) {
      expect(ex.en, owner).toBeTruthy();
      for (const t of parseJp(ex.ja)) {
        if (hasKanji(t.surface)) {
          expect(t.reading !== t.surface, `${owner}: ${t.surface} needs a reading`).toBe(true);
          expect(hasKanji(t.reading), `${owner}: reading of ${t.surface}`).toBe(false);
        }
      }
    }
  });
});

describe('tracks', () => {
  it('unlocks every track from an existing chapter', () => {
    for (const mod of MODULES) {
      for (const id of mod.unlockAfter ?? []) expect(CHAPTERS.some((c) => c.id === id), `${mod.id} → ${id}`).toBe(true);
    }
  });

  it('teaches every katakana in a katakana lesson with stroke data', () => {
    const taught = new Set(LESSONS_IN_ORDER.filter((l) => l.moduleId === 'katakana').flatMap((l) => l.itemIds));
    for (const item of ALL_ITEMS) {
      if (item.kind !== 'kana' || item.moduleId !== 'katakana') continue;
      if (item.id === 'kata-dji' || item.id === 'kata-dzu') continue;
      expect(taught.has(item.id), item.kana).toBe(true);
      if ([...item.kana].length === 1 && item.kana !== 'ヴ') expect(STROKE_DATA[item.kana], item.kana).toBeDefined();
    }
  });
});
