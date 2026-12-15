import { describe, expect, it } from 'vitest';
import { LESSONS_IN_ORDER, WORD_ITEMS, newlyReadableWords, getItem } from './registry';
import { BOOK_WORDS } from './vocabulary/natureWords';

describe('nature-method words', () => {
  it('imports the book vocabulary with unique ids and no duplicate meanings', () => {
    expect(BOOK_WORDS.length).toBeGreaterThan(200);
    expect(new Set(WORD_ITEMS.map((w) => w.id)).size).toBe(WORD_ITEMS.length);
    const meanings = BOOK_WORDS.map((w) => w.meaning);
    expect(new Set(meanings).size).toBe(meanings.length);
  });

  it('keeps the original word ids so saved progress survives', () => {
    for (const id of ['word-neko', 'word-sushi', 'word-konnichiwa']) expect(getItem(id)).toBeDefined();
  });

  it('every book word becomes readable in exactly one kana lesson, using only kana taught by then', () => {
    const unlocked = new Map<string, string>();
    for (const l of LESSONS_IN_ORDER.filter((x) => x.type === 'kana')) {
      for (const w of newlyReadableWords(l)) {
        expect(unlocked.has(w.id)).toBe(false);
        unlocked.set(w.id, l.id);
      }
    }
    // Words that need small っ are unlocked by the rule lesson instead of a kana lesson.
    const missing = BOOK_WORDS.filter((w) => !unlocked.has(w.id) && !w.kana.includes('っ'));
    expect(missing.map((w) => w.kana)).toEqual([]);
  });

  it('shows the first words in the lesson that makes them readable', () => {
    const k = LESSONS_IN_ORDER.find((l) => l.id === 'h1-k')!;
    expect(newlyReadableWords(k).map((w) => w.kana)).toContain('ここあ');
  });
});
