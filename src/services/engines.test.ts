import { describe, expect, it } from 'vitest';
import { BOX_INTERVALS, initialReviewState, itemWeight, scheduleReview, revisionPriority, type ItemStats } from './srs';
import { buildQuiz, computeDifficulty, computeRomajiAssist, selectItems, spreadOut } from './quizEngine';
import { computeLessonStates, recommendedLesson } from './progression';
import { levelFromXp, totalXpForLevel, xpToNextLevel } from '../game/xp/levels';
import { seededRng } from '../utils/random';
import { CHAPTERS, getItem, getLesson } from '../curriculum/registry';
import { DAY, MINUTE } from '../utils/date';

const NOW = new Date('2026-12-14T12:00:00').getTime();

describe('Leitner scheduling', () => {
  it('starts new items in box 0 due within minutes', () => {
    const s = initialReviewState(NOW);
    expect(s.box).toBe(0);
    expect(s.dueAt).toBe(NOW + BOX_INTERVALS[0]!);
  });

  it('promotes due items and lengthens the interval', () => {
    let s = { box: 0, dueAt: NOW, reviewCount: 0 };
    s = scheduleReview(s, true, NOW);
    expect(s.box).toBe(1);
    expect(s.dueAt).toBe(NOW + DAY);
    s = scheduleReview(s, true, s.dueAt);
    expect(s.box).toBe(2);
    expect(s.dueAt - (NOW + DAY)).toBe(3 * DAY);
  });

  it('does not promote correct answers given before the item is due', () => {
    const s = { box: 2, dueAt: NOW + 2 * DAY, reviewCount: 3 };
    const next = scheduleReview(s, true, NOW);
    expect(next.box).toBe(2);
    expect(next.dueAt).toBe(s.dueAt);
    expect(next.reviewCount).toBe(4);
  });

  it('schedules mistakes sooner and demotes the box', () => {
    const strong = scheduleReview({ box: 4, dueAt: NOW, reviewCount: 9 }, false, NOW);
    expect(strong.box).toBe(1);
    expect(strong.dueAt).toBeLessThanOrEqual(NOW + 10 * MINUTE);
    const weak = scheduleReview({ box: 2, dueAt: NOW, reviewCount: 2 }, false, NOW);
    expect(weak.box).toBe(0);
  });

  it('weights weak and due items above mastered ones', () => {
    const weak: ItemStats = { itemId: 'a', correct: 2, incorrect: 5, lapses: 2, box: 0, dueAt: NOW - 1 };
    const mastered: ItemStats = { itemId: 'b', correct: 20, incorrect: 1, lapses: 0, box: 5, dueAt: NOW + 20 * DAY };
    expect(itemWeight(weak, NOW)).toBeGreaterThan(itemWeight(mastered, NOW) * 3);
    expect(revisionPriority(weak, NOW)).toBeGreaterThan(revisionPriority(mastered, NOW));
  });
});

describe('adaptive quiz builder', () => {
  const vowels = getLesson('h1-vowels')!.itemIds;
  const kRow = getLesson('h1-k')!.itemIds;

  it('covers every focus item and respects the count', () => {
    const ids = selectItems({ focusItemIds: kRow, poolItemIds: vowels, count: 12, stats: new Map(), difficulty: 1, now: NOW, rng: seededRng(1) });
    expect(ids).toHaveLength(12);
    for (const id of kRow) expect(ids).toContain(id);
  });

  it('never repeats an item back-to-back when avoidable', () => {
    for (let seed = 1; seed < 30; seed++) {
      const ids = selectItems({ focusItemIds: vowels, poolItemIds: [], count: 12, stats: new Map(), difficulty: 1, now: NOW, rng: seededRng(seed) });
      for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]);
    }
    expect(spreadOut(['a', 'a', 'b', 'b'])).toEqual(['a', 'b', 'a', 'b']);
  });

  it('shows weak items more often without letting them take over', () => {
    const stats = new Map<string, ItemStats>([
      ['hira-a', { itemId: 'hira-a', correct: 1, incorrect: 8, lapses: 3, box: 0, dueAt: NOW - 1 }],
      ...vowels.slice(1).map((id) => [id, { itemId: id, correct: 15, incorrect: 0, lapses: 0, box: 5, dueAt: NOW + 30 * DAY }] as const),
    ]);
    let weakCount = 0;
    let total = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const ids = selectItems({ focusItemIds: [], poolItemIds: vowels, count: 10, stats, difficulty: 2, preferWeak: true, now: NOW, rng: seededRng(seed) });
      weakCount += ids.filter((id) => id === 'hira-a').length;
      total += ids.length;
      expect(new Set(ids).size).toBeGreaterThan(1);
    }
    const share = weakCount / total;
    expect(share).toBeGreaterThan(0.2); // far above a uniform 1/5 = 0.2 baseline…
    expect(share).toBeLessThanOrEqual(0.6); // …but capped
  });

  it('builds questions with exactly one correct, unambiguous answer', () => {
    // Include sound-alike pairs: じ/ぢ (ji), ず/づ (zu), お/を (o).
    const pool = [...getLesson('h2-z')!.itemIds, ...getLesson('h2-d')!.itemIds, 'hira-o', 'hira-wo', ...vowels];
    for (let seed = 1; seed <= 25; seed++) {
      const qs = buildQuiz({ focusItemIds: pool, poolItemIds: [], count: 20, stats: new Map(), difficulty: 3, now: NOW, rng: seededRng(seed) });
      for (const q of qs) {
        const labels = q.choices.map((c) => c.label);
        expect(new Set(labels).size, `duplicate labels in ${q.id}`).toBe(labels.length);
        expect(q.choices[q.correctIndex]!.itemId).toBe(q.itemId);
        const answer = getItem(q.itemId)!;
        // No other choice may be a valid reading of the same prompt.
        for (const [i, c] of q.choices.entries()) {
          if (i === q.correctIndex) continue;
          const other = getItem(c.itemId);
          if (other) expect(other.romaji, `${q.prompt}: ${c.label}`).not.toBe(answer.romaji);
        }
      }
    }
  });

  it('uses rule-specific distractors for reading questions', () => {
    const items = getLesson('h4-sokuon')!.itemIds;
    const qs = buildQuiz({ focusItemIds: items, poolItemIds: [], count: 6, stats: new Map(), difficulty: 2, now: NOW, rng: seededRng(3) });
    const kitte = qs.find((q) => q.itemId === 'rule-kitte');
    expect(kitte?.type).toBe('reading');
    expect(kitte?.choices.map((c) => c.label)).toContain('kitte');
    expect(kitte!.choices.some((c) => ['kite', 'kittsu', 'kiite'].includes(c.label))).toBe(true);
  });

  it('scales difficulty and fades romaji with progress', () => {
    expect(computeDifficulty({ kanaLearned: 5, recentAccuracy: 1 })).toBe(1);
    expect(computeDifficulty({ kanaLearned: 20, recentAccuracy: 0.8 })).toBe(2);
    expect(computeDifficulty({ kanaLearned: 40, recentAccuracy: 0.95 })).toBe(3);
    expect(computeRomajiAssist('auto', { kanaLearned: 5, recentAccuracy: null })).toBe('full');
    expect(computeRomajiAssist('auto', { kanaLearned: 25, recentAccuracy: 0.9 })).toBe('hint');
    expect(computeRomajiAssist('auto', { kanaLearned: 46, recentAccuracy: 0.9 })).toBe('none');
    expect(computeRomajiAssist('always', { kanaLearned: 46, recentAccuracy: 1 })).toBe('full');
  });
});

describe('course progression', () => {
  it('opens only the first lesson for a new learner', () => {
    const states = computeLessonStates(new Set());
    expect(states.get('h1-vowels')).toBe('available');
    expect(states.get('h1-k')).toBe('locked');
    expect(states.get('h2-g')).toBe('locked');
    expect(recommendedLesson(new Set())?.id).toBe('h1-vowels');
  });

  it('unlocks the next lesson and the next chapter in order', () => {
    expect(computeLessonStates(new Set(['h1-vowels'])).get('h1-k')).toBe('available');
    const ch1 = new Set(CHAPTERS[0]!.lessonIds);
    const states = computeLessonStates(ch1);
    expect(states.get('h2-g')).toBe('available');
    expect(states.get('h1-vowels')).toBe('completed');
    expect(recommendedLesson(ch1)?.id).toBe('h2-g');
  });
});

describe('player levels', () => {
  it('uses an increasing XP curve', () => {
    expect(xpToNextLevel(1)).toBe(100);
    expect(xpToNextLevel(2)).toBe(150);
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(totalXpForLevel(5)).level).toBe(5);
    expect(levelFromXp(totalXpForLevel(5) - 1).level).toBe(4);
    expect(levelFromXp(130).progress).toBeCloseTo(30 / 150);
  });
});
