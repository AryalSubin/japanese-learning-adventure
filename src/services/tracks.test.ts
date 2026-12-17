import { describe, expect, it } from 'vitest';
import { initialReviewState, scheduleGraded, bucketFor, BOX_INTERVALS } from './srs';
import { buildQuiz, canRead, wordSurface, type ScriptKnowledge } from './quizEngine';
import { computeChapterStates, computeLessonStates, recommendedLessonIn, trackPrerequisites } from './progression';
import { CHAPTERS, getItem, chaptersOf } from '../curriculum/registry';
import { seededRng } from '../utils/random';
import { DAY, MINUTE } from '../utils/date';
import type { WordItem } from '../types/curriculum';

const NOW = 1_800_000_000_000;

describe('graded spaced repetition', () => {
  const fresh = initialReviewState(NOW);

  it('brings "again" back within minutes and resets the box', () => {
    const s = scheduleGraded({ box: 3, dueAt: NOW - 1, reviewCount: 5 }, 'again', NOW);
    expect(s.box).toBe(1);
    expect(s.dueAt - NOW).toBeLessThanOrEqual(10 * MINUTE);
  });

  it('schedules hard ≈ 1 day, good ≥ 3 days, easy ≥ 7 days for a new card', () => {
    expect(scheduleGraded(fresh, 'hard', NOW).dueAt - NOW).toBe(DAY);
    expect(scheduleGraded(fresh, 'good', NOW).dueAt - NOW).toBeGreaterThanOrEqual(3 * DAY);
    expect(scheduleGraded(fresh, 'easy', NOW).dueAt - NOW).toBeGreaterThanOrEqual(7 * DAY);
  });

  it('grows intervals for mastered cards and caps at the last box', () => {
    let s = scheduleGraded(fresh, 'easy', NOW);
    for (let i = 0; i < 4; i++) s = scheduleGraded(s, 'easy', s.dueAt);
    expect(s.box).toBe(5);
    expect(s.dueAt - (s.lastReviewedAt ?? 0)).toBe(BOX_INTERVALS[5]);
    expect(bucketFor(s.box)).toBe('mastered');
  });

  it('does not promote a card reviewed before it is due (no cramming)', () => {
    const s = scheduleGraded(fresh, 'good', NOW);
    const again = scheduleGraded(s, 'easy', NOW + MINUTE);
    expect(again.box).toBe(s.box);
    expect(again.dueAt).toBe(s.dueAt);
  });

  it('lets "hard" pull an early review closer but never further away', () => {
    const s = scheduleGraded(fresh, 'easy', NOW);
    const hard = scheduleGraded(s, 'hard', NOW + MINUTE);
    expect(hard.dueAt).toBe(NOW + MINUTE + DAY);
  });
});

describe('learning tracks', () => {
  const none = new Set<string>();
  const all = (ids: readonly string[]) => new Set(ids);
  const chapterLessons = (id: string) => CHAPTERS.find((c) => c.id === id)!.lessonIds;

  it('opens only hiragana chapter 1 at the start', () => {
    const states = computeChapterStates(none);
    const open = CHAPTERS.filter((c) => states.get(c.id) !== 'locked').map((c) => c.id);
    expect(open).toEqual(['ch1-sakura-village']);
  });

  it('opens katakana after hiragana chapter 1, independent of later hiragana chapters', () => {
    const done = all(chapterLessons('ch1-sakura-village'));
    const states = computeChapterStates(done);
    expect(states.get('kt1-harbor')).toBe('available');
    expect(states.get('ch2-whispering-forest')).toBe('available');
    expect(states.get('kj1-shrine')).toBe('locked');
    expect(recommendedLessonIn('katakana', done)?.id).toBe('k1-vowels');
    expect(trackPrerequisites('kanji', done).map((c) => c.id)).toContain('ch4-mountain-of-echoes');
  });

  it('opens kanji after the hiragana course and keeps lessons in order inside a track', () => {
    const done = all(chaptersOf('hiragana').flatMap((c) => c.lessonIds));
    const lessons = computeLessonStates(done);
    expect(lessons.get('kj-p1')).toBe('available');
    expect(lessons.get('kj-p2')).toBe('locked');
    expect(trackPrerequisites('kanji', done)).toEqual([]);
  });
});

describe('script-aware word display', () => {
  const pan = getItem('nm-pan') as WordItem;
  const neko = getItem('word-neko') as WordItem;
  const kata = (s: string) => new Set([...s]);

  it('shows katakana words in hiragana until their katakana is known', () => {
    expect(pan.written).toBe('パン');
    expect(wordSurface(pan, { chars: new Set(), kanji: new Set() })).toBe(pan.kana);
    expect(wordSurface(pan, { chars: kata('パン'), kanji: new Set() })).toBe('パン');
  });

  it('shows kanji only once the kanji is learned', () => {
    expect(wordSurface(neko, { chars: new Set(), kanji: new Set() })).toBe('ねこ');
    expect(wordSurface(neko, { chars: new Set(), kanji: new Set(['猫']) })).toBe('猫');
    const k: ScriptKnowledge = { chars: kata('コーヒ'), kanji: new Set() };
    expect(canRead('コーヒー', k)).toBe(true);
    expect(canRead('コーラ', k)).toBe(false);
  });

  it('builds kanji questions with unique answers and kanji choices for meaning→kanji', () => {
    const ids = ['kanji-日', 'kanji-月', 'kanji-人', 'kanji-山', 'kanji-川', 'kanji-火', 'kanji-水'];
    const qs = buildQuiz({ focusItemIds: ids, poolItemIds: [], count: 21, stats: new Map(), difficulty: 3, now: NOW, rng: seededRng(4) });
    expect(new Set(qs.map((q) => q.type))).toEqual(new Set(['kanji-meaning', 'kanji-reading', 'meaning-kanji']));
    for (const q of qs) {
      expect(new Set(q.choices.map((c) => c.label)).size).toBe(q.choices.length);
      expect(q.choices[q.correctIndex]!.itemId).toBe(q.itemId);
      if (q.type === 'meaning-kanji') expect(q.choices.every((c) => [...c.label].length === 1)).toBe(true);
    }
  });

  it('keeps katakana distractors katakana', () => {
    const ids = ['kata-a', 'kata-i', 'kata-u', 'kata-e', 'kata-o'];
    const qs = buildQuiz({ focusItemIds: ids, poolItemIds: ['hira-ka', 'hira-ki'], count: 10, stats: new Map(), difficulty: 2, now: NOW, rng: seededRng(2), types: ['romaji-to-kana'] });
    for (const q of qs) for (const c of q.choices) expect(c.itemId.slice(0, 5), c.label).toBe(q.itemId.slice(0, 5));
  });
});
