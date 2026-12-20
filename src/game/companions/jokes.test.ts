import { beforeEach, describe, expect, it } from 'vitest';
import { JOKES } from './jokes';
import { pickJoke, resetHeardJokes } from './jokePicker';
import { parseJp, rubySegments } from '../../utils/furigana';

const hasKanji = (s: string) => /[\u4e00-\u9faf]/.test(s);

describe('pet jokes', () => {
  beforeEach(() => {
    localStorage.clear();
    resetHeardJokes();
  });

  it('has plenty of jokes with unique ids, in both languages', () => {
    expect(JOKES.length).toBeGreaterThanOrEqual(100);
    expect(new Set(JOKES.map((j) => j.id)).size).toBe(JOKES.length);
    for (const j of JOKES) {
      expect(j.ja.trim(), j.id).not.toBe('');
      expect(j.en.trim(), j.id).not.toBe('');
    }
  });

  it('gives every kanji word a reading the furigana can place', () => {
    for (const j of JOKES) {
      for (const t of parseJp(j.ja)) {
        if (!hasKanji(t.surface)) continue;
        expect(t.reading, `${j.id}: ${t.surface} needs a |reading`).not.toBe(t.surface);
        expect(() => rubySegments(t.surface, t.reading!), `${j.id}: ${t.surface}`).not.toThrow();
      }
    }
  });

  it('does not repeat a joke until every one has been heard', () => {
    const seen = new Set<string>();
    for (let i = 0; i < JOKES.length; i++) seen.add(pickJoke().id);
    expect(seen.size).toBe(JOKES.length);
  });

  it('keeps the most recent jokes out after running through them all', () => {
    const order: string[] = [];
    for (let i = 0; i < JOKES.length; i++) order.push(pickJoke().id);
    const recent = new Set(order.slice(-10));
    for (let i = 0; i < 10; i++) expect(recent.has(pickJoke().id)).toBe(false);
  });

  it('prefers jokes about what you are studying', () => {
    let kanji = 0;
    for (let i = 0; i < 200; i++) {
      resetHeardJokes();
      if (pickJoke({ topic: 'kanji', known: new Set() }).topic === 'kanji') kanji++;
    }
    // Kanji jokes are a small slice of the pool, but should come up often.
    expect(kanji / 200).toBeGreaterThan(0.25);
  });
});
