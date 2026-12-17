import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../database/db';
import { DEFAULT_PROFILE_ID } from '../database/init';
import { resetTestDatabase, lessonResult } from '../test/helpers';
import { COMPANIONS, friendshipLevel, friendshipProgress, pickLine, STARTER_COMPANION_ID } from '../game/companions/definitions';
import { ACHIEVEMENTS } from '../game/achievements/definitions';
import { chooseLine } from '../features/pets/usePet';
import { friendshipPoints } from './gameTransaction';
import { getItem, LESSONS_IN_ORDER } from '../curriculum/registry';
import { CONVERSATIONS } from '../curriculum/conversations/data';
import { computeStage, resolveAssistance } from './stageService';
import { DEFAULT_SETTINGS } from '../types/settings';
import { autoGrade, buildDeck, candidateItems, checkTypedAny, FLASHCARD_CATEGORIES, FLASHCARD_MODES, meaningAnswers } from './flashcardEngine';
import { saveFlashcardSession } from './flashcardService';
import { submitExerciseSession } from './exerciseService';
import { submitQuiz } from './learningService';
import { completeDailySession, isDailyComplete, planDaily, resolveSteps, startDailySession } from './dailyService';
import { jpPlain } from '../utils/furigana';
import { hasKanji } from '../utils/kana';
import { seededRng } from '../utils/random';
import { DAY } from '../utils/date';
import type { ActivityRecord, DailySessionRecord } from '../types/db';

describe('pets', () => {
  it('has the ten requested species plus extras, each with a distinct look', () => {
    const arts = new Set(COMPANIONS.map((c) => c.art));
    for (const a of ['shiba', 'cat', 'fox', 'rabbit', 'penguin', 'tanuki', 'owl', 'dragon', 'capybara', 'panda'] as const) expect(arts.has(a), a).toBe(true);
    expect(arts.size).toBe(COMPANIONS.length);
    expect(COMPANIONS.find((c) => c.id === STARTER_COMPANION_ID)?.unlocks.some((u) => u.type === 'starter')).toBe(true);
  });
  it('gives every pet lines for every moment, with translations and readings', () => {
    for (const c of COMPANIONS) {
      for (const [kind, lines] of Object.entries(c.lines)) {
        expect(lines.length, `${c.id} ${kind}`).toBeGreaterThan(0);
        for (const l of lines) {
          expect(l.en.length, `${c.id} ${kind}`).toBeGreaterThan(0);
          if (l.ja && hasKanji(jpPlain(l.ja))) expect(l.ja.includes('|'), `${c.id}: ${l.ja} needs readings`).toBe(true);
        }
      }
    }
  });
  it('only has special lines for items that exist', () => {
    for (const c of COMPANIONS) for (const id of Object.keys(c.itemLines ?? {})) expect(getItem(id), `${c.id} → ${id}`).toBeDefined();
  });
  it('unlocks pets through real milestones, never by payment of real money', () => {
    for (const c of COMPANIONS) {
      for (const u of c.unlocks) {
        expect(['starter', 'shop', 'achievement', 'chapter', 'map']).toContain(u.type);
        if (u.type === 'achievement') expect(ACHIEVEMENTS.some((a) => a.id === u.achievementId), `${c.id}: ${u.achievementId}`).toBe(true);
      }
    }
  });
  it('grows friendship by level thresholds', () => {
    expect(friendshipLevel(0)).toBe(1);
    expect(friendshipLevel(15)).toBe(2);
    expect(friendshipProgress(50)).toMatchObject({ level: 3, next: 100 });
    expect(friendshipPoints([{ type: 'lesson_completed', lessonId: 'h1-vowels', accuracy: 1, firstTime: true }])).toBeGreaterThan(0);
    expect(friendshipPoints([{ type: 'item_introduced', itemId: 'hira-a' }])).toBe(0);
  });
  it('respects friendship gates when picking lines', () => {
    const lines = [{ en: 'a' }, { en: 'b', minFriendship: 4 }];
    for (let i = 0; i < 20; i++) expect(pickLine(lines, 1)?.en).toBe('a');
  });
  it('encourages after two misses in a row and says item lines once', () => {
    const shiba = COMPANIONS.find((c) => c.art === 'shiba')!;
    const always = () => 0;
    chooseLine(shiba, 'incorrect', 1, undefined, always);
    const second = chooseLine(shiba, 'incorrect', 1, undefined, always);
    expect(shiba.lines.encourage).toContainEqual(second);
    const itemId = Object.keys(shiba.itemLines ?? {})[0]!;
    expect(chooseLine(shiba, 'correct', 1, itemId, always)).toEqual(shiba.itemLines![itemId]);
    expect(chooseLine(shiba, 'correct', 1, itemId, always)).not.toEqual(shiba.itemLines![itemId]);
  });
});

describe('learner stages', () => {
  const base = { basicHiragana: 46, basicKatakana: 46, kanjiLearned: 40, grammarDone: 10, conversationsDone: 10, accuracy: 0.9 };
  it('reduces help as the learner proves themselves', () => {
    expect(computeStage({ ...base, basicHiragana: 20 })).toBe(1);
    expect(computeStage({ ...base, basicKatakana: 10 })).toBe(2);
    expect(computeStage({ ...base, kanjiLearned: 5 })).toBe(3);
    expect(computeStage({ ...base, kanjiLearned: 20 })).toBe(4);
    expect(computeStage(base)).toBe(5);
    expect(computeStage({ ...base, accuracy: 0.6 })).toBe(2);
  });
  it('lets settings override the stage, and Hard Mode hide everything', () => {
    expect(resolveAssistance(1, DEFAULT_SETTINGS)).toMatchObject({ romaji: 'show', furigana: 'all', translation: 'show' });
    expect(resolveAssistance(1, { ...DEFAULT_SETTINGS, readingRomaji: 'off' }).romaji).toBe('hide');
    expect(resolveAssistance(5, { ...DEFAULT_SETTINGS, readingFurigana: 'on' }).furigana).toBe('all');
    expect(resolveAssistance(1, { ...DEFAULT_SETTINGS, hardMode: true })).toMatchObject({ romaji: 'hide', furigana: 'none', translation: 'after', hints: false });
  });
});

describe('flashcard engine', () => {
  it('offers seven modes and twenty topics', () => {
    expect(FLASHCARD_MODES.map((m) => m.id)).toEqual(['jp-meaning', 'en-jp', 'romaji-jp', 'katakana', 'kanji', 'listening', 'mixed']);
    expect(FLASHCARD_CATEGORIES.length).toBe(20);
  });
  it('accepts any listed meaning, ignoring case and articles', () => {
    expect(meaningAnswers('cat; kitty')).toEqual(expect.arrayContaining(['cat', 'kitty']));
    const neko = buildDeck({ mode: 'jp-meaning', size: 50, stats: new Map(), now: 0, onlyItemIds: ['word-neko'] })[0]!;
    expect(checkTypedAny(neko, 'Cat')).toBe(true);
    expect(checkTypedAny(neko, 'a cat')).toBe(true);
    expect(checkTypedAny(neko, 'dog')).toBe(false);
  });
  it('has kanji cards from the start, beginning with the first pack', () => {
    expect(candidateItems('kanji').length).toBe(50);
    const deck = buildDeck({ mode: 'kanji', size: 5, stats: new Map(), now: 0, rng: seededRng(1) });
    expect(deck.map((c) => c.itemId).sort()).toEqual(['kanji-人', 'kanji-山', 'kanji-川', 'kanji-日', 'kanji-月'].sort());
  });
  it('keeps the katakana deck to words written in katakana', () => {
    const items = candidateItems('katakana');
    expect(items.length).toBeGreaterThan(50);
    for (const i of items) expect(i.kind === 'word' && /^[\u30a0-\u30ffー・]+$/.test(i.written ?? ''), i.id).toBe(true);
    expect(items.some((i) => i.id === 'nm-nintendo')).toBe(false);
  });
  it('grades automatically from correctness, hints and speed', () => {
    expect(autoGrade(false, 1000, false)).toBe('again');
    expect(autoGrade(true, 1000, true)).toBe('hard');
    expect(autoGrade(true, 12_000, false)).toBe('hard');
    expect(autoGrade(true, 2000, false)).toBe('good');
  });
  it('always includes due cards and caps new cards when there is enough to review', () => {
    const now = 10 * DAY;
    const pool = candidateItems('jp-meaning');
    const dueId = pool[5]!.id;
    const stats = new Map(pool.slice(10, 40).map((i) => [i.id, { itemId: i.id, correct: 3, incorrect: 0, lapses: 0, box: 3, dueAt: now + DAY }]));
    stats.set(dueId, { itemId: dueId, correct: 2, incorrect: 1, lapses: 0, box: 2, dueAt: now - 1 });
    const deck = buildDeck({ mode: 'jp-meaning', size: 12, stats, now, rng: seededRng(3) });
    expect(deck.map((c) => c.itemId)).toContain(dueId);
    expect(deck.length).toBe(12);
    expect(deck.filter((c) => !stats.has(c.itemId)).length).toBeLessThanOrEqual(4);
  });
});

describe('daily session planning', () => {
  const input = { completed: new Set<string>(), reviewsDue: 0, learned: 0, kanjiLearned: 0, conversationsCleared: new Set<string>(), minutes: 15, petEnabled: true, petChallenge: 'meaning' as const, petName: 'Mochi' };
  it('gives a brand-new learner just the first lesson', () => {
    const steps = planDaily(input);
    expect(steps.map((s) => s.kind)).toEqual(['new']);
    expect(steps[0]!.target).toBe(LESSONS_IN_ORDER[0]!.id);
  });
  it('mixes review, new, sentence, conversation and an optional pet step later on', () => {
    const completed = new Set(LESSONS_IN_ORDER.filter((l) => l.chapterId === 'ch1-sakura-village' || l.chapterId === 'ch2-whispering-forest').map((l) => l.id));
    const steps = planDaily({ ...input, completed, reviewsDue: 8, learned: 30 });
    const kinds = steps.map((s) => s.kind);
    expect(kinds).toEqual(expect.arrayContaining(['review', 'new', 'script', 'sentence', 'conversation', 'pet']));
    expect(steps.find((s) => s.kind === 'pet')?.optional).toBe(true);
    expect(steps.find((s) => s.kind === 'sentence')?.target).toBe('gr-desu');
  });
  it('ticks steps from activity after the session started, one step per activity', () => {
    const session: DailySessionRecord = {
      id: 'x',
      profileId: 'p',
      date: '2026-01-01',
      startedAt: 1000,
      steps: [
        { kind: 'review', status: 'todo' },
        { kind: 'conversation', status: 'todo', target: 'c-meet' },
        { kind: 'new', status: 'todo', target: 'h1-k' },
      ],
    };
    const act = (type: ActivityRecord['type'], at: number): ActivityRecord => ({ profileId: 'p', date: 'd', at, type, activeMs: 0, count: 1, label: '' });
    const steps = resolveSteps(session, [act('flashcards', 500), act('reading', 2000)], new Set(['h1-k']));
    expect(steps.map((s) => s.status)).toEqual(['todo', 'done', 'done']);
    expect(isDailyComplete(steps)).toBe(false);
    expect(isDailyComplete([...steps.slice(1), { kind: 'review', status: 'skipped' }])).toBe(true);
    expect(isDailyComplete([{ kind: 'review', status: 'skipped' }])).toBe(false);
  });
});

describe('saving new kinds of practice', () => {
  beforeEach(resetTestDatabase);

  it('saves a flashcard session: schedule, history, activity and capped XP', async () => {
    await submitQuiz(lessonResult('h1-vowels'));
    const now = Date.now() + DAY;
    const before = await db.gameState.get(DEFAULT_PROFILE_ID);
    await saveFlashcardSession(
      [
        { itemId: 'hira-a', grade: 'good', mode: 'jp-meaning', responseMs: 1500, at: now },
        { itemId: 'hira-i', grade: 'again', mode: 'jp-meaning', responseMs: 4000, at: now },
        { itemId: 'hira-i', grade: 'good', mode: 'jp-meaning', responseMs: 2000, at: now + 1000 },
      ],
      'jp-meaning',
      60_000,
      now,
    );
    const log = await db.reviewLog.where('profileId').equals(DEFAULT_PROFILE_ID).toArray();
    expect(log.length).toBe(3);
    const a = await db.reviewItems.get(`${DEFAULT_PROFILE_ID}:hira-a`);
    expect(a!.dueAt).toBeGreaterThan(now + DAY / 2);
    const i = await db.reviewItems.get(`${DEFAULT_PROFILE_ID}:hira-i`);
    expect(i!.dueAt).toBeLessThan(a!.dueAt);
    const ip = await db.characterProgress.get(`${DEFAULT_PROFILE_ID}:hira-i`);
    expect(ip!.incorrect).toBeGreaterThanOrEqual(1);
    const activity = await db.activityLog.where('profileId').equals(DEFAULT_PROFILE_ID).toArray();
    expect(activity.some((x) => x.type === 'flashcards')).toBe(true);
    const after = await db.gameState.get(DEFAULT_PROFILE_ID);
    expect(after!.xp).toBeGreaterThanOrEqual(before!.xp);
  });

  it('completes a grammar lesson once and records conversation progress', async () => {
    for (const id of ['h1-vowels', 'h1-k', 'h1-s', 'h1-t']) await submitQuiz(lessonResult(id));
    for (const l of LESSONS_IN_ORDER.filter((x) => x.chapterId === 'ch1-sakura-village' || x.chapterId === 'ch2-whispering-forest')) {
      if (l.type !== 'grammar') await submitQuiz(lessonResult(l.id));
    }
    const results = [1, 2, 3, 4].map((n) => ({ exerciseId: `g-desu-${n}`, correct: n !== 4, score: n !== 4 ? 1 : 0 }));
    const first = await submitExerciseSession({ skillKind: 'grammar', skillId: 'g-desu', lessonId: 'gr-desu', results, hardMode: false, activeMs: 1000 });
    expect(first.passed).toBe(true);
    expect(first.firstTime).toBe(true);
    const lp = await db.lessonProgress.get(`${DEFAULT_PROFILE_ID}:gr-desu`);
    expect(lp?.status).toBe('completed');
    const again = await submitExerciseSession({ skillKind: 'grammar', skillId: 'g-desu', lessonId: 'gr-desu', results, hardMode: false, activeMs: 1000 });
    expect(again.firstTime).toBe(false);
    expect(again.summary.reasons.some((r) => r.includes('Completed'))).toBe(false);

    const convo = CONVERSATIONS[0]!;
    const out = await submitExerciseSession({ skillKind: 'conversation', skillId: convo.id, results: convo.exercises.map((e) => ({ exerciseId: e.id, correct: true, score: 1 })), hardMode: true, activeMs: 1000 });
    expect(out.passed).toBe(true);
    const rec = await db.skillProgress.get(`${DEFAULT_PROFILE_ID}:conversation:${convo.id}`);
    expect(rec?.completedAt).toBeDefined();
    expect(rec?.hardModeCleared).toBe(true);
  });

  it('rewards the daily session once', async () => {
    await submitQuiz(lessonResult('h1-vowels'));
    const session = await startDailySession([{ kind: 'review', status: 'done' }]);
    const summary = await completeDailySession(session.id);
    expect(summary?.xp).toBeGreaterThan(0);
    expect(await completeDailySession(session.id)).toBeNull();
    const saved = await db.dailySessions.get(session.id);
    expect(saved?.completedAt).toBeDefined();
  });
});
