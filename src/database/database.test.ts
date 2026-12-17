import { describe, expect, it, beforeEach, vi } from 'vitest';
import { Dexie } from 'dexie';
import { db, JapaneseLearningDB } from './db';
import { applySchema, CURRENT_SCHEMA_VERSION } from './migrations';
import { DEFAULT_PROFILE_ID, ensureProfile } from './init';
import { resetTestDatabase, lessonResult } from '../test/helpers';
import { submitQuiz, recordWritingPractice, pickUpMapCollectible } from '../services/learningService';
import { purchaseItem, setActiveCompanion, toggleDecoration, ShopError } from '../game/shop/shopService';
import { createBackup, importBackup, parseBackup, replaceProfileData, resetProgress } from '../services/backupService';
import { CHAPTERS } from '../curriculum/registry';
import { levelFromXp } from '../game/xp/levels';
import { DAY } from '../utils/date';
import type { WritingEvaluation } from '../types/writing';

const P = DEFAULT_PROFILE_ID;
const game = () => db.gameState.get(P).then((g) => g!);

beforeEach(async () => {
  await resetTestDatabase();
});

describe('database initialisation', () => {
  it('creates the default profile, game state, settings and starter companion', async () => {
    expect(await db.profiles.get(P)).toBeDefined();
    const g = await game();
    expect(g.xp).toBe(0);
    expect(g.coins).toBe(0);
    expect(g.activeCompanionId).toBe('companion-mochi');
    expect((await db.settings.get(P))?.romajiMode).toBe('auto');
    expect(await db.companions.count()).toBe(1);
    expect(db.verno).toBe(CURRENT_SCHEMA_VERSION);
  });

  it('is idempotent', async () => {
    await ensureProfile();
    await ensureProfile();
    expect(await db.profiles.count()).toBe(1);
    expect(await db.companions.count()).toBe(1);
  });

  it('survives closing and reopening (persistence)', async () => {
    await submitQuiz(lessonResult('h1-vowels'));
    const before = await game();
    db.close();
    const reopened = new JapaneseLearningDB();
    await reopened.open();
    const after = await reopened.gameState.get(P);
    expect(after?.xp).toBe(before.xp);
    expect(await reopened.lessonProgress.count()).toBe(1);
    reopened.close();
    await db.open();
  });
});

describe('schema migrations', () => {
  it('upgrades an old database, backfilling study history and new settings fields', async () => {
    const name = 'MigrationTestDB';
    await Dexie.delete(name);
    const v1 = new Dexie(name);
    applySchema(v1, 1);
    await v1.open();
    await v1.table('settings').add({ id: P, profileId: P, romajiMode: 'always' });
    await v1.table('quizAttempts').add({
      id: 'old-1', profileId: P, kind: 'lesson', lessonId: 'h1-vowels', startedAt: 1, finishedAt: Date.now(),
      total: 10, correct: 9, accuracy: 0.9, activeMs: 30_000, romajiAssist: 'full', passed: true, answers: [],
    });
    v1.close();

    const upgraded = new JapaneseLearningDB(name);
    await upgraded.open();
    expect(upgraded.verno).toBe(CURRENT_SCHEMA_VERSION);
    const activity = await upgraded.activityLog.toArray();
    expect(activity).toHaveLength(1);
    expect(activity[0]?.activeMs).toBe(30_000);
    const settings = await upgraded.settings.get(P);
    expect(settings?.romajiMode).toBe('always'); // preserved
    expect(settings?.dailyGoal).toBe(0); // backfilled
    expect(settings?.musicMood).toBe('auto');
    expect(settings?.hardMode).toBe(false); // v3 backfill
    expect(settings?.readingFurigana).toBe('auto');
    upgraded.close();
    await Dexie.delete(name);
  });

  it('upgrades v2 → v3 without touching hiragana progress', async () => {
    const name = 'MigrationTestDB3';
    await Dexie.delete(name);
    const v2 = new Dexie(name);
    applySchema(v2, 2);
    await v2.open();
    await v2.table('settings').add({ id: P, profileId: P, romajiMode: 'hint', dailyGoal: 30 });
    const progress = {
      id: `${P}:hira-ka`, profileId: P, itemId: 'hira-ka', moduleId: 'hiragana', correct: 7, incorrect: 1, streak: 3,
      lapses: 0, learnedAt: 5, traceSessions: 1, freehandSessions: 0, writingBest: 0,
    };
    await v2.table('characterProgress').add(progress);
    await v2.table('reviewItems').add({ id: `${P}:hira-ka`, profileId: P, itemId: 'hira-ka', box: 3, dueAt: 99, reviewCount: 4 });
    await v2.table('lessonProgress').add({ id: `${P}:h1-vowels`, profileId: P, lessonId: 'h1-vowels', status: 'completed', attempts: 1, bestAccuracy: 1 });
    v2.close();

    const upgraded = new JapaneseLearningDB(name);
    await upgraded.open();
    expect(await upgraded.characterProgress.get(`${P}:hira-ka`)).toEqual(progress);
    expect((await upgraded.reviewItems.get(`${P}:hira-ka`))?.box).toBe(3);
    expect((await upgraded.lessonProgress.get(`${P}:h1-vowels`))?.status).toBe('completed');
    const settings = await upgraded.settings.get(P);
    expect(settings?.romajiMode).toBe('hint');
    expect(settings?.dailyGoal).toBe(30);
    expect(settings?.petEnabled).toBe(true);
    expect(await upgraded.skillProgress.count()).toBe(0);
    await upgraded.reviewLog.add({ profileId: P, itemId: 'hira-ka', at: 1, mode: 'a', grade: 'good', box: 4, responseMs: 900 });
    expect(await upgraded.reviewLog.count()).toBe(1);
    upgraded.close();
    await Dexie.delete(name);
  });
});

describe('lesson completion transaction', () => {
  it('saves the attempt, learns items, schedules reviews and pays rewards once', async () => {
    const res = await submitQuiz(lessonResult('h1-vowels'));
    expect(res.passed).toBe(true);
    expect(res.lessonCompleted).toBe(true);

    expect(await db.quizAttempts.count()).toBe(1);
    const progress = await db.characterProgress.toArray();
    expect(progress.filter((p) => p.learnedAt)).toHaveLength(5);
    expect(progress.find((p) => p.itemId === 'hira-a')?.correct).toBe(2);
    const reviews = await db.reviewItems.toArray();
    expect(reviews).toHaveLength(5);
    expect(reviews.every((r) => r.box === 1)).toBe(true);
    expect((await db.lessonProgress.get(`${P}:h1-vowels`))?.status).toBe('completed');

    // 50 lesson + 20 perfect + 5×5 learned + achievements (first steps 20, first five 20, perfect start 30) + mission rewards (varies)
    const g = await game();
    expect(g.xp).toBeGreaterThanOrEqual(50 + 20 + 25 + 70);
    expect(res.summary.achievementIds).toEqual(expect.arrayContaining(['first-steps', 'first-five', 'perfect-start']));
    expect(g.streakCurrent).toBe(1);
    expect(await db.activityLog.count()).toBe(1);
  });

  it('never pays lesson rewards twice (idempotent rewards)', async () => {
    await submitQuiz(lessonResult('h1-vowels'));
    const afterFirst = await game();
    const ledgerFirst = await db.rewardLedger.count();
    const second = await submitQuiz(lessonResult('h1-vowels'));
    const afterSecond = await game();
    expect(second.lessonCompleted).toBe(false);
    expect(afterSecond.coins).toBe(afterFirst.coins); // practice XP only, no coins
    expect(afterSecond.xp - afterFirst.xp).toBeLessThanOrEqual(20); // 10 correct × 2 practice XP
    const keys = (await db.rewardLedger.toArray()).map((r) => r.key);
    expect(keys.filter((k) => k === 'lesson:h1-vowels:complete')).toHaveLength(1);
    expect(await db.rewardLedger.count()).toBeGreaterThan(ledgerFirst);
  });

  it('requires 80% to pass and keeps earlier rewards after a failed retry', async () => {
    const fail = await submitQuiz(lessonResult('h1-vowels', { wrong: 3 })); // 7/10
    expect(fail.passed).toBe(false);
    expect((await db.lessonProgress.get(`${P}:h1-vowels`))?.status).toBe('in_progress');
    expect((await db.characterProgress.toArray()).some((p) => p.learnedAt)).toBe(false);
    expect(await db.reviewItems.count()).toBe(0);

    const pass = await submitQuiz(lessonResult('h1-vowels', { wrong: 2 })); // 8/10 = 80%
    expect(pass.passed).toBe(true);
    const xp = (await game()).xp;
    await submitQuiz(lessonResult('h1-vowels', { wrong: 5 })); // failed revisit
    expect((await game()).xp).toBeGreaterThanOrEqual(xp);
    expect((await db.lessonProgress.get(`${P}:h1-vowels`))?.status).toBe('completed');
  });

  it('rolls back everything if any part of the transaction fails', async () => {
    const spy = vi.spyOn(db.reviewItems, 'put').mockRejectedValueOnce(new Error('disk full'));
    await expect(submitQuiz(lessonResult('h1-vowels'))).rejects.toThrow();
    spy.mockRestore();
    expect(await db.quizAttempts.count()).toBe(0);
    expect(await db.rewardLedger.count()).toBe(0);
    expect((await game()).xp).toBe(0);
    expect(await db.lessonProgress.count()).toBe(0);
  });

  it('awards chapter rewards and chapter items when a chapter is finished', async () => {
    const ch1 = CHAPTERS[0]!;
    let last;
    for (const lessonId of ch1.lessonIds) last = await submitQuiz(lessonResult(lessonId, { perItem: 1 }));
    expect(last!.summary.chapterIds).toContain(ch1.id);
    expect(await db.collections.get(`${P}:card-sakura-village`)).toBeDefined();
    expect(await db.inventory.get(`${P}:deco-stone-lantern`)).toBeDefined();
    // Hiragana hero unlocks the dragon companion.
    expect(await db.companions.get(`${P}:companion-ryu`)).toBeDefined();
    const g = await game();
    expect(levelFromXp(g.xp).level).toBeGreaterThan(1);
    expect(await db.rewardLedger.get(`${P}:level:2`)).toBeDefined();
  });
});

describe('spaced repetition persistence', () => {
  it('promotes due items and demotes mistakes across sessions', async () => {
    const t0 = Date.now();
    await submitQuiz(lessonResult('h1-vowels', { at: t0 }));
    const t1 = t0 + DAY + 1000;
    // Revision session the next day: 'hira-a' wrong, others right.
    const r = lessonResult('h1-vowels', { at: t1, perItem: 1, wrong: 1 });
    await submitQuiz({ ...r, kind: 'revision', lessonId: undefined } as never, t1);
    const a = await db.reviewItems.get(`${P}:hira-a`);
    const i = await db.reviewItems.get(`${P}:hira-i`);
    expect(a?.box).toBe(0);
    expect(a!.dueAt).toBeLessThan(t1 + 60 * 60 * 1000);
    expect(i?.box).toBe(2);
    expect(i!.dueAt).toBe(t1 + 3 * DAY);
  });
});

describe('streaks', () => {
  it('counts consecutive days, resets after gaps and never removes XP', async () => {
    const day0 = new Date('2026-03-01T10:00:00').getTime();
    await submitQuiz(lessonResult('h1-vowels', { at: day0 }), day0);
    await submitQuiz(lessonResult('h1-vowels', { at: day0 + DAY }), day0 + DAY);
    expect((await game()).streakCurrent).toBe(2);
    const xp = (await game()).xp;
    await submitQuiz(lessonResult('h1-vowels', { at: day0 + 5 * DAY }), day0 + 5 * DAY);
    const g = await game();
    expect(g.streakCurrent).toBe(1);
    expect(g.streakLongest).toBe(2);
    expect(g.xp).toBeGreaterThanOrEqual(xp);
  });

  it('uses streak protection for a missed day', async () => {
    const day0 = new Date('2026-03-01T10:00:00').getTime();
    await submitQuiz(lessonResult('h1-vowels', { at: day0 }), day0);
    await db.gameState.update(P, { streakFreezes: 1 });
    await submitQuiz(lessonResult('h1-vowels', { at: day0 + 2 * DAY }), day0 + 2 * DAY);
    const g = await game();
    expect(g.streakCurrent).toBe(2);
    expect(g.streakFreezes).toBe(0);
  });
});

describe('missions', () => {
  it('creates three daily missions and completes them from learning events', async () => {
    const res = await submitQuiz(lessonResult('h1-vowels'));
    const missions = await db.missionProgress.toArray();
    expect(missions).toHaveLength(3);
    const done = missions.filter((m) => m.completedAt);
    expect(res.summary.missionIds.length).toBe(done.length);
    // Re-submitting never re-pays a completed mission.
    const ledger = (await db.rewardLedger.toArray()).filter((r) => r.key.startsWith('mission:')).length;
    await submitQuiz(lessonResult('h1-vowels'));
    expect((await db.rewardLedger.toArray()).filter((r) => r.key.startsWith('mission:')).length).toBeGreaterThanOrEqual(ledger);
    const keys = (await db.rewardLedger.toArray()).map((r) => r.key).filter((k) => k.startsWith('mission:'));
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('writing practice rewards', () => {
  const evaluation = (score: number): WritingEvaluation => ({
    score, stars: score >= 85 ? 3 : 2, expectedStrokes: 3, drawnStrokes: 3, issues: [], strokes: [], summary: '',
  });

  it('pays first-time and excellent bonuses once per character and mode', async () => {
    const s1 = await recordWritingPractice('hira-a', 'freehand', evaluation(90), 20_000);
    expect(s1.achievementIds).toContain('writing-apprentice');
    expect(await db.companions.get(`${P}:companion-usa`)).toBeDefined();
    const xp1 = (await game()).xp;
    await recordWritingPractice('hira-a', 'freehand', evaluation(95), 20_000);
    const xp2 = (await game()).xp;
    expect(xp2 - xp1).toBe(4); // only the small capped session XP
    const p = await db.characterProgress.get(`${P}:hira-a`);
    expect(p?.freehandSessions).toBe(2);
    expect(p?.writingBest).toBe(95);
    expect(p?.learnedAt).toBeUndefined(); // writing never changes lesson progression
  });
});

describe('shop and companions', () => {
  it('rejects purchases without enough coins', async () => {
    await expect(purchaseItem('companion-kitsu')).rejects.toBeInstanceOf(ShopError);
    expect(await db.companions.get(`${P}:companion-kitsu`)).toBeUndefined();
  });

  it('buys an item once, deducting coins atomically', async () => {
    await db.gameState.update(P, { coins: 1000 });
    await purchaseItem('companion-kitsu');
    expect((await game()).coins).toBe(600);
    expect(await db.companions.get(`${P}:companion-kitsu`)).toBeDefined();
    await expect(purchaseItem('companion-kitsu')).rejects.toThrow(/already own/);
    expect((await game()).coins).toBe(600);
    await setActiveCompanion('companion-kitsu');
    expect((await game()).activeCompanionId).toBe('companion-kitsu');
  });

  it('refuses to sell earned-only items and to equip unowned ones', async () => {
    await db.gameState.update(P, { coins: 5000 });
    await expect(purchaseItem('companion-ryu')).rejects.toThrow(/earned/);
    await expect(setActiveCompanion('companion-ryu')).rejects.toThrow();
    await expect(toggleDecoration('deco-torii')).rejects.toThrow();
  });

  it('limits the garden to three decorations', async () => {
    await db.gameState.update(P, { coins: 5000 });
    for (const id of ['deco-wind-chime', 'deco-daruma', 'deco-tea-set', 'deco-koi-pond']) await purchaseItem(id);
    await toggleDecoration('deco-wind-chime');
    await toggleDecoration('deco-daruma');
    await toggleDecoration('deco-tea-set');
    await expect(toggleDecoration('deco-koi-pond')).rejects.toThrow(/room for 3/);
    await toggleDecoration('deco-daruma');
    expect((await game()).decorationIds).toEqual(['deco-wind-chime', 'deco-tea-set']);
  });

  it('only lets map collectibles be picked up after their lesson', async () => {
    await expect(pickUpMapCollectible('card-omamori')).rejects.toThrow(/Complete/);
    for (const l of ['h1-vowels', 'h1-k', 'h1-s', 'h1-t', 'h1-n', 'h1-h']) await submitQuiz(lessonResult(l, { perItem: 1 }));
    const s = await pickUpMapCollectible('card-omamori');
    expect(s.itemIds).toContain('card-omamori');
    const again = await pickUpMapCollectible('card-omamori');
    expect(again.xp).toBe(0);
  });
});

describe('backup, import and reset', () => {
  it('exports every learner table with version metadata', async () => {
    await submitQuiz(lessonResult('h1-vowels'));
    const backup = await createBackup();
    expect(backup.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(backup.data.quizAttempts).toHaveLength(1);
    expect(backup.data.characterProgress).toHaveLength(5);
    expect(backup.data.rewardLedger!.length).toBeGreaterThan(0);
    expect(parseBackup(JSON.stringify(backup)).ok).toBe(true);
  });

  it('replaces current data on import after making a safety backup', async () => {
    await submitQuiz(lessonResult('h1-vowels'));
    const snapshot = await createBackup();
    const snapshotXp = (await game()).xp;
    await submitQuiz(lessonResult('h1-k'));
    expect((await game()).xp).toBeGreaterThan(snapshotXp);

    const parsed = parseBackup(JSON.stringify(snapshot));
    if (!parsed.ok) throw new Error(parsed.errors.join());
    const { safetyBackupId } = await importBackup(parsed.backup);
    expect((await game()).xp).toBe(snapshotXp);
    expect(await db.lessonProgress.get(`${P}:h1-k`)).toBeUndefined();
    const safety = await db.backups.get(safetyBackupId);
    expect(safety?.reason).toBe('before-import');
    expect(JSON.parse(safety!.payload).data.lessonProgress).toHaveLength(2);
  });

  it('rejects invalid files without touching data', async () => {
    await submitQuiz(lessonResult('h1-vowels'));
    expect(parseBackup('not json').ok).toBe(false);
    expect(parseBackup('{"format":"something-else"}').ok).toBe(false);
    const backup = await createBackup();
    const tampered = { ...backup, data: { ...backup.data, gameState: [{ ...(backup.data.gameState![0] as object), xp: 'lots' }] } };
    const result = parseBackup(JSON.stringify(tampered));
    expect(result.ok).toBe(false);
    const newer = parseBackup(JSON.stringify({ ...backup, schemaVersion: CURRENT_SCHEMA_VERSION + 1 }));
    expect(newer.ok).toBe(false);
    if (!newer.ok) expect(newer.errors[0]).toMatch(/newer version/);
  });

  it('keeps the original data if the replacement fails midway', async () => {
    await submitQuiz(lessonResult('h1-vowels'));
    const xp = (await game()).xp;
    const backup = await createBackup();
    const spy = vi.spyOn(db.achievements, 'bulkAdd').mockRejectedValueOnce(new Error('quota exceeded'));
    await expect(replaceProfileData(backup)).rejects.toThrow();
    spy.mockRestore();
    expect((await game()).xp).toBe(xp);
    expect(await db.quizAttempts.count()).toBe(1);
  });

  it('resets progress only after creating a safety backup', async () => {
    await submitQuiz(lessonResult('h1-vowels'));
    const { safetyBackupId } = await resetProgress();
    expect((await game()).xp).toBe(0);
    expect(await db.quizAttempts.count()).toBe(0);
    expect(await db.companions.count()).toBe(1); // starter companion re-created
    const safety = await db.backups.get(safetyBackupId);
    expect(safety?.reason).toBe('before-reset');
    expect(JSON.parse(safety!.payload).data.quizAttempts).toHaveLength(1);
  });
});
