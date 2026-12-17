import { db } from '../../database/db';
import type { AchievementStats } from '../../types/game';
import { ACHIEVEMENTS } from './definitions';
import { grantReward, type GameTx } from '../rewards/rewardService';
import { rewardKeys } from '../rewards/rules';
import { BASIC_KANA_IDS, BASIC_KATAKANA_IDS, CHAPTERS, KANA_ITEMS, getItem, getLesson } from '../../curriculum/registry';
import { isChapterComplete } from '../../services/progression';
import { levelFromXp } from '../xp/levels';

const KANA_IDS = new Set(KANA_ITEMS.map((k) => k.id));

/** Computes achievement inputs from stored progress (never from UI state). */
export async function computeAchievementStats(profileId: string): Promise<AchievementStats> {
  const [progress, lessons, attempts, reviews, gameState, collections, missions, skills, reviewLogCount, daily] = await Promise.all([
    db.characterProgress.where('profileId').equals(profileId).toArray(),
    db.lessonProgress.where('[profileId+status]').equals([profileId, 'completed']).toArray(),
    db.quizAttempts.where('profileId').equals(profileId).toArray(),
    db.reviewItems.where('profileId').equals(profileId).toArray(),
    db.gameState.get(profileId),
    db.collections.where('profileId').equals(profileId).toArray(),
    db.missionProgress.where('profileId').equals(profileId).toArray(),
    db.skillProgress.where('profileId').equals(profileId).toArray(),
    db.reviewLog.where('profileId').equals(profileId).count(),
    db.dailySessions.where('profileId').equals(profileId).toArray(),
  ]);
  const learned = progress.filter((p) => p.learnedAt !== undefined);
  const completedLessonIds = new Set(lessons.map((l) => l.lessonId));
  const readingAnswersCorrect = attempts
    .flatMap((a) => a.answers)
    .filter((a) => a.correct && (a.type === 'reading' || a.type === 'word-to-meaning')).length;

  return {
    itemsLearned: learned.length,
    kanaLearned: learned.filter((p) => KANA_IDS.has(p.itemId)).length,
    basicKanaLearned: learned.filter((p) => BASIC_KANA_IDS.has(p.itemId)).length,
    lessonsCompleted: completedLessonIds.size,
    completedLessonIds,
    completedChapterIds: new Set(CHAPTERS.filter((c) => isChapterComplete(c, completedLessonIds)).map((c) => c.id)),
    perfectQuizzes: attempts.filter((a) => a.total >= 5 && a.correct === a.total).length,
    streakLongest: gameState?.streakLongest ?? 0,
    masteredItems: reviews.filter((r) => r.box >= 4).length,
    writingSessions: progress.reduce((s, p) => s + p.traceSessions + p.freehandSessions, 0),
    goodWritingSessions: progress.reduce((s, p) => s + (p.writingGood ?? 0), 0),
    readingAnswersCorrect,
    collectiblesOwned: collections.length,
    missionsCompleted: missions.filter((m) => m.completedAt !== undefined).length,
    bestSpeedScore: attempts.filter((a) => a.kind === 'speed').reduce((best, a) => Math.max(best, a.correct * 10), 0),
    level: levelFromXp(gameState?.xp ?? 0).level,
    wordsLearned: learned.filter((p) => getItem(p.itemId)?.kind === 'word' && !p.itemId.startsWith('punct-')).length,
    kanjiLearned: learned.filter((p) => getItem(p.itemId)?.kind === 'kanji').length,
    basicKatakanaLearned: learned.filter((p) => BASIC_KATAKANA_IDS.has(p.itemId)).length,
    conversationsCompleted: skills.filter((k) => k.kind === 'conversation' && k.completedAt !== undefined).length,
    grammarCompleted: [...completedLessonIds].filter((id) => getLesson(id)?.type === 'grammar').length,
    hardModeClears: skills.filter((k) => k.hardModeCleared).length,
    flashcardReviews: reviewLogCount,
    dailySessionsCompleted: daily.filter((d) => d.completedAt !== undefined).length,
  };
}

/** Unlocks every achievement whose target is now met. Runs inside a game transaction. */
export async function evaluateAchievements(tx: GameTx): Promise<void> {
  const stats = await computeAchievementStats(tx.profileId);
  for (const def of ACHIEVEMENTS) {
    const recordId = `${tx.profileId}:${def.id}`;
    if (await db.achievements.get(recordId)) continue;
    const [current, target] = def.progress(stats);
    if (current < target) continue;
    await db.achievements.add({ id: recordId, profileId: tx.profileId, achievementId: def.id, unlockedAt: tx.now });
    await grantReward(tx, {
      key: rewardKeys.achievement(def.id),
      reason: `Achievement: ${def.title}`,
      xp: def.reward.xp,
      coins: def.reward.coins,
      ...(def.reward.itemIds ? { itemIds: def.reward.itemIds } : {}),
    });
    tx.summary.achievementIds.push(def.id);
  }
}
