import { db } from '../database/db';
import { progressId } from '../database/repositories/progressRepository';
import { getLesson } from '../curriculum/registry';
import type { LearningEvent, RewardSummary } from '../types/game';
import type { ExerciseResult } from '../types/exercise';
import type { SkillProgressRecord } from '../types/db';
import { runGameTransaction } from './gameTransaction';
import { grantReward, practiceXpToday } from '../game/rewards/rewardService';
import { REWARDS, rewardKeys } from '../game/rewards/rules';
import { EXERCISE_PASS, sessionAccuracy } from './exerciseEngine';
import { createId } from '../utils/random';

export interface ExerciseSubmission {
  skillKind: 'grammar' | 'conversation';
  skillId: string;
  /** The grammar lesson this session completes, if any. */
  lessonId?: string | undefined;
  results: readonly ExerciseResult[];
  hardMode: boolean;
  activeMs: number;
}

export interface ExerciseOutcome {
  accuracy: number;
  passed: boolean;
  firstTime: boolean;
  summary: RewardSummary;
}

/**
 * Saves a grammar or conversation session in one transaction: skill
 * progress, lesson completion (grammar), activity, rewards, streak,
 * missions, achievements and pet friendship.
 */
export async function submitExerciseSession(s: ExerciseSubmission, now = Date.now()): Promise<ExerciseOutcome> {
  if (s.results.length === 0) throw new Error('No answers to save');
  const accuracy = sessionAccuracy(s.results);
  const passed = accuracy >= EXERCISE_PASS;
  const lesson = s.lessonId ? getLesson(s.lessonId) : undefined;

  const { result, summary } = await runGameTransaction(async (tx) => {
    const events: LearningEvent[] = [];
    const id = `${tx.profileId}:${s.skillKind}:${s.skillId}`;
    const prev = await db.skillProgress.get(id);
    const firstTime = passed && !prev?.completedAt;
    const correct = s.results.filter((r) => r.correct).length;
    const record: SkillProgressRecord = {
      id,
      profileId: tx.profileId,
      kind: s.skillKind,
      skillId: s.skillId,
      attempts: (prev?.attempts ?? 0) + 1,
      correct: (prev?.correct ?? 0) + correct,
      incorrect: (prev?.incorrect ?? 0) + (s.results.length - correct),
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
      lastPracticedAt: now,
      ...(prev?.completedAt ? { completedAt: prev.completedAt } : passed ? { completedAt: now } : {}),
      ...(prev?.hardModeCleared || (passed && s.hardMode) ? { hardModeCleared: true } : {}),
    };
    await db.skillProgress.put(record);

    if (lesson) {
      const lpId = progressId(tx.profileId, lesson.id);
      const lp = (await db.lessonProgress.get(lpId)) ?? {
        id: lpId, profileId: tx.profileId, lessonId: lesson.id, chapterId: lesson.chapterId, moduleId: lesson.moduleId,
        status: 'in_progress' as const, attempts: 0, bestAccuracy: 0, lastAccuracy: 0, startedAt: now,
      };
      lp.attempts++;
      lp.lastAccuracy = accuracy;
      lp.bestAccuracy = Math.max(lp.bestAccuracy, accuracy);
      let lessonFirst = false;
      if (passed && lp.status !== 'completed') {
        lp.status = 'completed';
        lp.completedAt = now;
        lessonFirst = true;
      }
      await db.lessonProgress.put(lp);
      if (passed) {
        events.push({ type: 'lesson_completed', lessonId: lesson.id, accuracy, firstTime: lessonFirst });
        await grantReward(tx, { key: rewardKeys.lessonComplete(lesson.id), reason: `Completed "${lesson.title}"`, ...REWARDS.lessonComplete });
      }
    } else if (passed) {
      await grantReward(tx, { key: `skill:${s.skillKind}:${s.skillId}:complete`, reason: 'Conversation cleared', xp: 40, coins: 20 });
    }
    if (passed && s.hardMode) {
      await grantReward(tx, { key: `skill:${s.skillKind}:${s.skillId}:hard`, reason: 'Cleared in Hard Mode', xp: 30, coins: 20 });
    }
    // Repeat practice: small capped XP.
    if (!firstTime) {
      const remaining = Math.max(0, REWARDS.practiceXpPerDay - (await practiceXpToday(tx)));
      const xp = Math.min(remaining, correct * REWARDS.xpPerCorrect);
      if (xp > 0) await grantReward(tx, { key: rewardKeys.attempt(createId('ex')), reason: 'Practice', xp, coins: 0 });
    }

    events.push({ type: 'exercise_completed', skillKind: s.skillKind, skillId: s.skillId, accuracy, firstTime, hardMode: s.hardMode });
    await db.activityLog.add({
      profileId: tx.profileId,
      date: tx.date,
      at: now,
      type: s.skillKind === 'grammar' ? 'grammar' : 'reading',
      activeMs: s.activeMs,
      count: s.results.length,
      label: `${s.skillKind === 'grammar' ? (lesson?.title ?? 'Grammar') : 'Conversation'}: ${Math.round(accuracy * 100)}%`,
    });
    return { result: { firstTime }, events };
  }, { now });

  return { accuracy, passed, firstTime: result.firstTime, summary };
}
