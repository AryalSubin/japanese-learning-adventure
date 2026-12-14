import { db } from '../../database/db';
import { daysBetween } from '../../utils/date';
import { grantReward, type GameTx } from '../rewards/rewardService';
import { REWARDS, rewardKeys } from '../rewards/rules';

/**
 * Gentle streaks:
 * - any meaningful learning activity on a calendar day counts (no minimum time),
 * - missing days only resets the streak counter; XP, coins and achievements are never touched,
 * - earned streak protection tokens automatically cover missed days.
 */
export async function touchStreak(tx: GameTx): Promise<void> {
  const state = await db.gameState.get(tx.profileId);
  if (!state || state.lastActiveDate === tx.date) return;

  let current: number;
  if (!state.lastActiveDate) {
    current = 1;
  } else {
    const gap = daysBetween(state.lastActiveDate, tx.date);
    if (gap <= 0) return; // device clock moved backwards: ignore
    const missed = gap - 1;
    if (missed === 0) {
      current = state.streakCurrent + 1;
    } else if (state.streakCurrent > 0 && state.streakFreezes >= missed) {
      state.streakFreezes -= missed;
      current = state.streakCurrent + 1;
      tx.summary.reasons.push(`Streak protection covered ${missed} missed day${missed > 1 ? 's' : ''}`);
    } else {
      current = 1;
    }
  }
  state.streakCurrent = current;
  state.streakLongest = Math.max(state.streakLongest, current);
  state.lastActiveDate = tx.date;
  await db.gameState.put(state);

  for (const m of REWARDS.streakMilestones) {
    if (current >= m.days) {
      await grantReward(tx, {
        key: rewardKeys.streak(m.days),
        reason: `${m.days}-day streak`,
        xp: m.xp,
        coins: m.coins,
        streakFreezes: m.freezes,
      });
    }
  }
}
