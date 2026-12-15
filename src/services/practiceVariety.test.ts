import { describe, expect, it } from 'vitest';
import { buildQuiz, chooseType, selectItems, supportedTypes } from './quizEngine';
import { WORD_ITEMS, getItem } from '../curriculum/registry';
import { quizReducer, initQuizSession } from '../features/quizzes/quizSession';
import { seededRng } from '../utils/random';

const NOW = 1_700_000_000_000;
const words = WORD_ITEMS.filter((w) => !w.id.startsWith('punct-') && w.category === 'things').map((w) => w.id);

describe('practice variety', () => {
  it('uses every item once before repeating any (large pool)', () => {
    for (let seed = 1; seed < 15; seed++) {
      const ids = selectItems({ focusItemIds: [], poolItemIds: words.slice(0, 40), count: 30, stats: new Map(), difficulty: 2, now: NOW, rng: seededRng(seed) });
      expect(new Set(ids).size).toBe(30);
    }
  });

  it('caps repeats at 2 when the pool is a bit smaller than the session', () => {
    const ids = selectItems({ focusItemIds: [], poolItemIds: words.slice(0, 12), count: 20, stats: new Map(), difficulty: 2, now: NOW, rng: seededRng(3) });
    const counts = new Map<string, number>();
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(2);
    expect(ids).toHaveLength(20);
  });

  it('favours items not seen recently', () => {
    const pool = words.slice(0, 30);
    const recent = pool.slice(0, 15);
    let fromRecent = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const ids = selectItems({ focusItemIds: [], poolItemIds: pool, count: 10, stats: new Map(), difficulty: 2, now: NOW, recentIds: recent, rng: seededRng(seed) });
      fromRecent += ids.filter((id) => recent.includes(id)).length;
    }
    expect(fromRecent / 300).toBeLessThan(0.4); // uniform would be 0.5
  });

  it('words support meaning-to-word and listen; loanwords also decode', () => {
    const plain = getItem('word-neko')!;
    const loan = WORD_ITEMS.find((w) => w.loanword)!;
    expect(supportedTypes(plain)).toEqual(expect.arrayContaining(['meaning-to-word', 'listen']));
    expect(supportedTypes(plain)).not.toContain('decode');
    expect(supportedTypes(loan)).toContain('decode');
  });

  it('builds the new question types with exactly one correct answer and no spoiler prompt', () => {
    const loan = WORD_ITEMS.filter((w) => w.loanword).map((w) => w.id).slice(0, 30);
    for (const type of ['meaning-to-word', 'listen', 'decode'] as const) {
      const qs = buildQuiz({ focusItemIds: [], poolItemIds: loan, count: 20, stats: new Map(), difficulty: 3, now: NOW, types: [type], rng: seededRng(7) });
      expect(qs.length).toBe(20);
      for (const q of qs) {
        expect(q.type).toBe(type);
        expect(new Set(q.choices.map((c) => c.label)).size).toBe(q.choices.length);
        expect(q.choices[q.correctIndex]!.itemId).toBe(q.itemId);
        if (type === 'listen') expect(q.prompt).toBe('');
      }
    }
  });

  it('never picks the same type three times in a row', () => {
    const item = getItem('word-neko')!;
    const rng = seededRng(5);
    const seen: ReturnType<typeof chooseType>[] = [];
    for (let i = 0; i < 200; i++) {
      seen.push(chooseType(item, undefined, 2, rng, seen));
      if (i >= 2) expect(!(seen[i] === seen[i - 1] && seen[i] === seen[i - 2])).toBe(true);
    }
  });

  it('requeues a second-chance question after a mistake, once per item', () => {
    const qs = buildQuiz({ focusItemIds: [], poolItemIds: words.slice(0, 10), count: 4, stats: new Map(), difficulty: 2, now: NOW, retries: true, rng: seededRng(2) });
    let s = initQuizSession(qs, 0);
    const wrong = (qs[0]!.correctIndex + 1) % qs[0]!.choices.length;
    s = quizReducer(s, { type: 'answer', choice: wrong, now: 1, requeue: true });
    expect(s.questions).toHaveLength(5);
    expect(s.questions[4]!.isRetry).toBe(true);
    expect(s.questions[4]!.itemId).toBe(qs[0]!.itemId);
    // Missing the retry does not queue another.
    s = quizReducer(s, { type: 'next', now: 2 });
    s = quizReducer(s, { type: 'finish' });
    expect(s.questions).toHaveLength(5);
  });

  it('never offers two right answers', () => {
    const pairs = [['nm-aka', 'nm-akai'], ['nm-seki', 'nm-zaseki'], ['nm-miruku', 'nm-gyunyu'], ['rule-matcha', 'nm-matcha']];
    for (const [a, b] of pairs) {
      for (const type of ['word-to-meaning', 'meaning-to-word'] as const) {
        const qs = buildQuiz({ focusItemIds: [b!], poolItemIds: [a!, 'word-neko', 'word-inu', 'word-tori'], focusShare: 1, count: 2, stats: new Map(), difficulty: 3, now: NOW, types: [type], rng: seededRng(4) });
        expect(qs.length).toBeGreaterThan(0);
        for (const q of qs) expect(q.choices.map((c) => c.itemId), `${a} / ${b}`).not.toContain(a);
      }
    }
  });

  it('fills the session even when most of the pool is weak', () => {
    for (const [size, weak] of [[20, 15], [12, 10], [20, 20]] as const) {
      const pool = words.slice(0, size);
      const stats = new Map(pool.slice(0, weak).map((id) => [id, { itemId: id, correct: 1, incorrect: 2, lapses: 0 }]));
      for (let seed = 1; seed < 15; seed++) {
        const ids = selectItems({ focusItemIds: [], poolItemIds: pool, count: 20, stats, difficulty: 2, now: NOW, rng: seededRng(seed) });
        expect(ids).toHaveLength(20);
      }
    }
  });
});
