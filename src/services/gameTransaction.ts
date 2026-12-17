import { db, profileTables } from '../database/db';
import { getActiveProfileId } from '../database/init';
import type { LearningEvent, RewardSummary } from '../types/game';
import { toLocalDateKey } from '../utils/date';
import { emptySummary, grantReward, type GameTx } from '../game/rewards/rewardService';
import { rewardKeys } from '../game/rewards/rules';
import { levelFromXp, levelUpCoins, levelUpStreakFreezes } from '../game/xp/levels';
import { touchStreak } from '../game/streak/streakService';
import { ensureDailyMissions, trackMissions } from '../game/missions/missionService';
import { evaluateAchievements } from '../game/achievements/achievementService';
import { checkChapterCompletion } from '../game/adventure/chapterService';

/**
 * Runs a learning operation and all of its game consequences in ONE Dexie
 * read-write transaction across every learner table. Either everything is
 * saved (quiz result, progress, schedule, XP, coins, missions, achievements,
 * ledger) or nothing is.
 *
 * `work` performs the learning-side writes and returns the domain events it
 * produced; the game engine then reacts to those events.
 */
export async function runGameTransaction<T>(
  work: (tx: GameTx) => Promise<{ result: T; events: LearningEvent[] }>,
  options: { now?: number; profileId?: string } = {},
): Promise<{ result: T; summary: RewardSummary }> {
  const now = options.now ?? Date.now();
  const profileId = options.profileId ?? getActiveProfileId();
  const date = toLocalDateKey(now);

  // Missions are created outside the main transaction (their own small transaction).
  await ensureDailyMissions(profileId, date, now);

  return db.transaction('rw', profileTables(), async () => {
    const state = await db.gameState.get(profileId);
    if (!state) throw new Error('Game state missing');
    const tx: GameTx = { profileId, now, date, summary: emptySummary(levelFromXp(state.xp).level) };

    const { result, events } = await work(tx);
    await processEvents(tx, events);
    return { result, summary: tx.summary };
  });
}

/** Applies game consequences of learning events. Must run inside runGameTransaction. */
export async function processEvents(tx: GameTx, events: readonly LearningEvent[]): Promise<void> {
  const meaningful = events.some((e) => e.type !== 'item_introduced');
  if (meaningful) await touchStreak(tx);
  await growFriendship(tx, events);
  await trackMissions(tx, events);
  if (events.some((e) => e.type === 'lesson_completed')) await checkChapterCompletion(tx);

  // Achievements and level rewards can feed each other (XP → level → achievement),
  // so settle them until nothing new is granted.
  for (let round = 0; round < 4; round++) {
    const before = tx.summary.reasons.length;
    await evaluateAchievements(tx);
    await grantLevelRewards(tx);
    if (tx.summary.reasons.length === before) break;
  }
  const state = await db.gameState.get(tx.profileId);
  tx.summary.levelAfter = levelFromXp(state?.xp ?? 0).level;
}

async function grantLevelRewards(tx: GameTx): Promise<void> {
  const state = await db.gameState.get(tx.profileId);
  if (!state) return;
  const level = levelFromXp(state.xp).level;
  for (let l = 2; l <= level; l++) {
    await grantReward(tx, {
      key: rewardKeys.level(l),
      reason: `Reached level ${l}`,
      xp: 0,
      coins: levelUpCoins(l),
      streakFreezes: levelUpStreakFreezes(l),
    });
  }
}

/** Friendship points for shared learning. Purely cosmetic: it unlocks pet lines and idle animations. */
export function friendshipPoints(events: readonly LearningEvent[]): number {
  let points = 0;
  for (const e of events) {
    if (e.type === 'lesson_completed') points += e.firstTime ? 5 : 2;
    else if (e.type === 'quiz_completed' || e.type === 'revision_completed' || e.type === 'challenge_completed') points += 2;
    else if (e.type === 'flashcards_completed') points += e.reviewed >= 5 ? 2 : 1;
    else if (e.type === 'exercise_completed') points += 3;
    else if (e.type === 'writing_completed') points += 1;
    else if (e.type === 'daily_completed') points += 5;
  }
  return Math.min(points, 12);
}

async function growFriendship(tx: GameTx, events: readonly LearningEvent[]): Promise<void> {
  const points = friendshipPoints(events);
  if (points === 0) return;
  const state = await db.gameState.get(tx.profileId);
  if (!state) return;
  const id = `${tx.profileId}:${state.activeCompanionId}`;
  const pet = await db.companions.get(id);
  if (!pet) return;
  await db.companions.put({ ...pet, affection: (pet.affection ?? 0) + points });
}
