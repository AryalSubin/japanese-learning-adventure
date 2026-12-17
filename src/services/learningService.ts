import { db } from '../database/db';
import { getActiveProfileId } from '../database/init';
import { emptyProgress, progressId } from '../database/repositories/progressRepository';
import { getLesson, getModuleForLesson, requireItem } from '../curriculum/registry';
import type { LearningEvent, RewardSummary } from '../types/game';
import type { QuizResult } from '../types/quiz';
import type { QuizAttemptRecord, ReviewItemRecord } from '../types/db';
import type { WritingEvaluation, WritingMode } from '../types/writing';
import { initialReviewState, scheduleReview } from './srs';
import { runGameTransaction } from './gameTransaction';
import { grantReward, nextDailyKey, practiceXpToday, type GameTx } from '../game/rewards/rewardService';
import { REWARDS, rewardKeys } from '../game/rewards/rules';
import { collectMapItem } from '../game/adventure/chapterService';
import { createId } from '../utils/random';
import { toLocalDateKey } from '../utils/date';
import { isLessonUnlocked } from './progression';
import { progressRepository } from '../database/repositories/progressRepository';

export const PASS_THRESHOLD = 0.8;

export interface QuizSubmission {
  attemptId: string;
  passed: boolean;
  /** True when this attempt completed the lesson for the first time. */
  lessonCompleted: boolean;
  summary: RewardSummary;
}

/** Records that a lesson was opened (no rewards). Throws if the lesson is locked. */
export async function startLesson(lessonId: string, now = Date.now()): Promise<void> {
  const profileId = getActiveProfileId();
  const lesson = getLesson(lessonId);
  if (!lesson) throw new Error(`Unknown lesson: ${lessonId}`);
  await db.transaction('rw', db.lessonProgress, async () => {
    const completed = await progressRepository.completedLessonIds(profileId);
    if (!isLessonUnlocked(lessonId, completed)) throw new Error('This lesson is still locked.');
    const existing = await db.lessonProgress.get(progressId(profileId, lessonId));
    if (existing) return;
    await db.lessonProgress.add({
      id: progressId(profileId, lessonId),
      profileId,
      lessonId,
      chapterId: lesson.chapterId,
      moduleId: lesson.moduleId,
      status: 'in_progress',
      attempts: 0,
      bestAccuracy: 0,
      lastAccuracy: 0,
      startedAt: now,
    });
  });
}

/** Marks an item as seen in a lesson's teaching steps (not yet "learned"). */
export async function markItemIntroduced(itemId: string, now = Date.now()): Promise<void> {
  const profileId = getActiveProfileId();
  const item = requireItem(itemId);
  await db.transaction('rw', db.characterProgress, async () => {
    const rec = (await db.characterProgress.get(progressId(profileId, itemId))) ?? emptyProgress(profileId, itemId, item.moduleId);
    if (rec.introducedAt) return;
    rec.introducedAt = now;
    await db.characterProgress.put(rec);
  });
}

/** Saves answers into per-item statistics and the spaced-repetition schedule. */
async function applyAnswers(tx: GameTx, result: QuizResult, learnNow: ReadonlySet<string>): Promise<void> {
  // Aggregate per item: one SRS outcome per item per session.
  const outcome = new Map<string, boolean>();
  for (const a of result.answers) outcome.set(a.itemId, (outcome.get(a.itemId) ?? true) && a.correct);

  for (const a of result.answers) {
    const item = requireItem(a.itemId);
    const rec = (await db.characterProgress.get(progressId(tx.profileId, a.itemId))) ?? emptyProgress(tx.profileId, a.itemId, item.moduleId);
    if (a.correct) {
      rec.correct++;
      rec.streak++;
    } else {
      if (rec.streak >= 2 || rec.correct >= 3) rec.lapses++;
      rec.incorrect++;
      rec.streak = 0;
    }
    rec.lastAnsweredAt = tx.now;
    await db.characterProgress.put(rec);
  }

  for (const [itemId, correct] of outcome) {
    const id = progressId(tx.profileId, itemId);
    const existing = await db.reviewItems.get(id);
    const progress = await db.characterProgress.get(id);
    const learned = progress?.learnedAt !== undefined || learnNow.has(itemId);
    if (!existing && !learned) continue; // not learned yet: no schedule
    const base = existing ?? { ...initialReviewState(tx.now), dueAt: tx.now };
    const next = scheduleReview(base, correct, tx.now);
    const record: ReviewItemRecord = {
      id,
      profileId: tx.profileId,
      itemId,
      createdAt: existing?.createdAt ?? tx.now,
      box: next.box,
      dueAt: next.dueAt,
      reviewCount: next.reviewCount,
      ...(next.lastReviewedAt !== undefined ? { lastReviewedAt: next.lastReviewedAt } : {}),
    };
    await db.reviewItems.put(record);
  }
}

/** XP for repeatable practice, respecting the daily cap. */
async function grantPracticeXp(tx: GameTx, attemptId: string, xp: number, reason: string): Promise<void> {
  const remaining = Math.max(0, REWARDS.practiceXpPerDay - (await practiceXpToday(tx)));
  const amount = Math.min(xp, remaining);
  if (amount > 0) await grantReward(tx, { key: rewardKeys.attempt(attemptId), reason, xp: amount, coins: 0 });
}

/**
 * Saves a finished quiz and applies every consequence in one transaction:
 * quiz history, item statistics, review schedule, lesson status, learned
 * items, rewards, streak, missions, chapter completion and achievements.
 */
export async function submitQuiz(result: QuizResult, now = Date.now()): Promise<QuizSubmission> {
  if (result.answers.length === 0) throw new Error('Cannot submit an empty quiz.');
  const lesson = result.lessonId ? getLesson(result.lessonId) : undefined;
  if (result.kind === 'lesson' && !lesson) throw new Error(`Unknown lesson: ${result.lessonId}`);

  const { result: out, summary } = await runGameTransaction(async (tx) => {
    const events: LearningEvent[] = [];
    const attemptId = createId('quiz');
    const threshold = lesson ? (getModuleForLesson(lesson.id)?.quiz.passThreshold ?? PASS_THRESHOLD) : PASS_THRESHOLD;
    const passed = result.accuracy >= threshold;

    const attempt: QuizAttemptRecord = {
      id: attemptId,
      profileId: tx.profileId,
      kind: result.kind,
      ...(result.lessonId ? { lessonId: result.lessonId } : {}),
      startedAt: result.startedAt,
      finishedAt: result.finishedAt,
      total: result.total,
      correct: result.correct,
      accuracy: result.accuracy,
      activeMs: result.activeMs,
      romajiAssist: result.romajiAssist,
      passed,
      answers: result.answers,
    };
    await db.quizAttempts.add(attempt);

    // Items become "learned" when their lesson quiz is passed.
    const learnNow = new Set<string>();
    let lessonCompleted = false;
    if (lesson) {
      const lpId = progressId(tx.profileId, lesson.id);
      const lp = (await db.lessonProgress.get(lpId)) ?? {
        id: lpId, profileId: tx.profileId, lessonId: lesson.id, chapterId: lesson.chapterId, moduleId: lesson.moduleId,
        status: 'in_progress' as const, attempts: 0, bestAccuracy: 0, lastAccuracy: 0, startedAt: result.startedAt,
      };
      lp.attempts++;
      lp.lastAccuracy = result.accuracy;
      lp.bestAccuracy = Math.max(lp.bestAccuracy, result.accuracy);
      if (passed && lp.status !== 'completed') {
        lp.status = 'completed';
        lp.completedAt = tx.now;
        lessonCompleted = true;
      }
      await db.lessonProgress.put(lp);

      if (passed) {
        for (const itemId of lesson.itemIds) {
          const p = await db.characterProgress.get(progressId(tx.profileId, itemId));
          if (!p?.learnedAt) learnNow.add(itemId);
        }
        events.push({ type: 'lesson_completed', lessonId: lesson.id, accuracy: result.accuracy, firstTime: lessonCompleted });
      }
    }

    await applyAnswers(tx, result, learnNow);

    for (const itemId of learnNow) {
      const item = requireItem(itemId);
      const id = progressId(tx.profileId, itemId);
      const rec = (await db.characterProgress.get(id)) ?? emptyProgress(tx.profileId, itemId, item.moduleId);
      rec.learnedAt = tx.now;
      rec.introducedAt ??= tx.now;
      await db.characterProgress.put(rec);
      events.push({ type: 'item_learned', itemId });
      await grantReward(tx, { key: rewardKeys.itemLearned(itemId), reason: `Learned ${item.kana}`, ...REWARDS.itemLearned });
    }

    for (const a of result.answers) {
      events.push({
        type: 'question_answered',
        itemId: a.itemId,
        correct: a.correct,
        questionType: a.type,
        romajiFree: a.type === 'word-to-meaning' && !a.usedHint && result.romajiAssist !== 'full',
        quizKind: result.kind,
      });
    }

    // ── Rewards ───────────────────────────────────────────────────────────
    const perfect = result.total >= 5 && result.correct === result.total;
    if (lesson && passed) {
      const base = lesson.type === 'review' ? REWARDS.reviewLessonComplete : REWARDS.lessonComplete;
      const first = await grantReward(tx, { key: rewardKeys.lessonComplete(lesson.id), reason: `Completed "${lesson.title}"`, ...base });
      if (perfect) await grantReward(tx, { key: rewardKeys.lessonPerfect(lesson.id), reason: `Perfect score in "${lesson.title}"`, ...REWARDS.lessonPerfect });
      if (!first) await grantPracticeXp(tx, attemptId, result.correct * REWARDS.xpPerCorrect, `Revisited "${lesson.title}"`);
    } else if (lesson) {
      // Failed attempt: small XP for the effort; nothing earlier is lost.
      await grantPracticeXp(tx, attemptId, result.correct, `Practised "${lesson.title}"`);
    } else {
      const bonus = perfect ? REWARDS.practicePerfectBonus.xp : 0;
      await grantPracticeXp(tx, attemptId, result.correct * REWARDS.xpPerCorrect + bonus, 'Practice');
      if (result.kind === 'revision') {
        const key = await nextDailyKey(tx, (n) => rewardKeys.revision(tx.date, n), REWARDS.revisionSessionsPerDay);
        if (key) await grantReward(tx, { key, reason: 'Revision session', ...REWARDS.revisionSession });
        events.push({ type: 'revision_completed', count: result.total });
      } else if (result.kind === 'speed' || result.kind === 'perfect') {
        const key = await nextDailyKey(tx, (n) => rewardKeys.challenge(tx.date, n), REWARDS.challengesPerDay);
        if (key) await grantReward(tx, { key, reason: 'Timed challenge', xp: 0, coins: REWARDS.challengeCoins });
        events.push({ type: 'challenge_completed', mode: result.kind, score: result.correct * 10, accuracy: result.accuracy });
      } else if (result.correct > 0) {
        const key = await nextDailyKey(tx, (n) => rewardKeys.practiceCoins(tx.date, n), REWARDS.practiceCoinSessionsPerDay);
        if (key) await grantReward(tx, { key, reason: 'Practice session', xp: 0, coins: REWARDS.practiceCoins });
      }
    }
    events.push({ type: 'quiz_completed', kind: result.kind, accuracy: result.accuracy, total: result.total, correct: result.correct });

    await db.activityLog.add({
      profileId: tx.profileId,
      date: tx.date,
      at: tx.now,
      type: result.kind === 'lesson' ? 'lesson' : result.kind === 'revision' ? 'revision' : result.kind === 'speed' || result.kind === 'perfect' ? 'challenge' : 'quiz',
      activeMs: result.activeMs,
      count: result.total,
      label: lesson ? `${lesson.title}: ${Math.round(result.accuracy * 100)}%` : `${labelForKind(result.kind)}: ${result.correct}/${result.total}`,
    });

    return { result: { attemptId, passed, lessonCompleted }, events };
  }, { now });

  return { ...out, summary };
}

export function labelForKind(kind: QuizResult['kind']): string {
  const labels: Record<QuizResult['kind'], string> = {
    lesson: 'Lesson quiz',
    recognition: 'Recognition',
    reverse: 'Reverse recognition',
    mixed: 'Mixed practice',
    mistakes: 'Mistake revision',
    revision: 'Revision',
    vocabulary: 'Vocabulary',
    reading: 'Reading challenge',
    speed: 'Speed challenge',
    perfect: 'Perfect streak',
    today: "Today's mix",
    garden: 'Word garden',
    loanword: 'Loanword detective',
    listen: 'Listening',
    katakana: 'Katakana practice',
    kanji: 'Kanji practice',
  };
  return labels[kind];
}

/** Saves a writing practice result with bonus rewards (writing never gates progression). */
export async function recordWritingPractice(
  itemId: string,
  mode: WritingMode,
  evaluation: WritingEvaluation,
  activeMs: number,
  now = Date.now(),
): Promise<RewardSummary> {
  const item = requireItem(itemId);
  const { summary } = await runGameTransaction(async (tx) => {
    const id = progressId(tx.profileId, itemId);
    const rec = (await db.characterProgress.get(id)) ?? emptyProgress(tx.profileId, itemId, item.moduleId);
    if (mode === 'trace') rec.traceSessions++;
    else rec.freehandSessions++;
    rec.writingBest = Math.max(rec.writingBest, evaluation.score);
    if (evaluation.score >= 70) rec.writingGood = (rec.writingGood ?? 0) + 1;
    await db.characterProgress.put(rec);

    const label = mode === 'trace' ? 'tracing' : 'freehand writing';
    await grantReward(tx, { key: rewardKeys.writingFirst(itemId, mode), reason: `First ${label} of ${item.kana}`, ...REWARDS.writingFirst });
    if (evaluation.score >= 85) {
      await grantReward(tx, { key: rewardKeys.writingExcellent(itemId, mode), reason: `Excellent ${label} of ${item.kana}`, ...REWARDS.writingExcellent });
    }
    const key = await nextDailyKey(tx, (n) => rewardKeys.writingSession(tx.date, n), REWARDS.writingSessionsPerDay);
    if (key) await grantReward(tx, { key, reason: 'Writing practice', xp: REWARDS.writingSessionXp, coins: 0 });

    await db.activityLog.add({
      profileId: tx.profileId,
      date: tx.date,
      at: tx.now,
      type: 'writing',
      activeMs,
      count: 1,
      label: `Wrote ${item.kana} (${label}): ${evaluation.score}/100`,
    });
    return { result: null, events: [{ type: 'writing_completed', itemId, mode, score: evaluation.score }] };
  }, { now });
  return summary;
}

/** Records study time spent on lesson teaching steps (no rewards; counts toward history). */
export async function recordStudyTime(label: string, activeMs: number, count: number, now = Date.now()): Promise<void> {
  if (activeMs < 1000) return;
  const profileId = getActiveProfileId();
  await db.activityLog.add({ profileId, date: toLocalDateKey(now), at: now, type: 'study', activeMs, count, label });
}

export async function pickUpMapCollectible(collectibleId: string, now = Date.now()): Promise<RewardSummary> {
  const { summary } = await runGameTransaction(async (tx) => {
    await collectMapItem(tx, collectibleId);
    return { result: null, events: [] };
  }, { now });
  return summary;
}

/** Revision control from the chart: make an item due immediately. */
export async function scheduleForReviewNow(itemId: string, now = Date.now()): Promise<boolean> {
  const profileId = getActiveProfileId();
  return db.transaction('rw', db.reviewItems, async () => {
    const rec = await db.reviewItems.get(progressId(profileId, itemId));
    if (!rec) return false;
    rec.dueAt = now;
    await db.reviewItems.put(rec);
    return true;
  });
}
