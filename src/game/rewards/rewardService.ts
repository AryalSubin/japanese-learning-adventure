import { db } from '../../database/db';
import type { RewardGrant, RewardSummary } from '../../types/game';
import type { AcquisitionSource } from '../../types/db';
import { getCatalogItem } from '../shop/catalog';
import { REWARDS } from './rules';

/**
 * Context for one game transaction: collects everything the learner earned
 * so the UI can celebrate it afterwards.
 */
export interface GameTx {
  profileId: string;
  now: number;
  /** Local date key (YYYY-MM-DD) of `now`. */
  date: string;
  summary: RewardSummary;
}

export function emptySummary(level: number): RewardSummary {
  return {
    xp: 0,
    coins: 0,
    levelBefore: level,
    levelAfter: level,
    achievementIds: [],
    missionIds: [],
    itemIds: [],
    chapterIds: [],
    reasons: [],
  };
}

export function hasRewards(s: RewardSummary): boolean {
  return (
    s.xp > 0 ||
    s.coins > 0 ||
    s.levelAfter > s.levelBefore ||
    s.achievementIds.length > 0 ||
    s.missionIds.length > 0 ||
    s.itemIds.length > 0 ||
    s.chapterIds.length > 0
  );
}

/**
 * Grants a reward exactly once. Must run inside a Dexie transaction that
 * includes rewardLedger, gameState and the ownership tables.
 *
 * The ledger row's primary key is `${profileId}:${grant.key}`; if it already
 * exists the grant is skipped. `add` (not `put`) is used so that even a race
 * would fail with a ConstraintError and roll back the whole transaction
 * instead of paying twice.
 */
export async function grantReward(tx: GameTx, grant: RewardGrant): Promise<boolean> {
  const ledgerId = `${tx.profileId}:${grant.key}`;
  if (await db.rewardLedger.get(ledgerId)) return false;

  await db.rewardLedger.add({
    id: ledgerId,
    profileId: tx.profileId,
    key: grant.key,
    reason: grant.reason,
    xp: grant.xp,
    coins: grant.coins,
    itemIds: [...(grant.itemIds ?? [])],
    createdAt: tx.now,
  });

  const state = await db.gameState.get(tx.profileId);
  if (!state) throw new Error('Game state missing');
  state.xp += grant.xp;
  state.coins += grant.coins;
  if (grant.coins > 0) state.totalCoinsEarned += grant.coins;
  if (grant.streakFreezes) {
    state.streakFreezes = Math.min(REWARDS.maxStreakFreezes, state.streakFreezes + grant.streakFreezes);
  }
  await db.gameState.put(state);

  tx.summary.xp += grant.xp;
  tx.summary.coins += grant.coins;
  tx.summary.reasons.push(grant.reason);
  for (const itemId of grant.itemIds ?? []) {
    if (await unlockItem(tx, itemId, 'reward')) tx.summary.itemIds.push(itemId);
  }
  return true;
}

/** Adds a catalog item to the learner's collection. Returns false if already owned. */
export async function unlockItem(tx: GameTx, itemId: string, source: AcquisitionSource): Promise<boolean> {
  const item = getCatalogItem(itemId);
  if (!item) throw new Error(`Unknown catalog item: ${itemId}`);
  const id = `${tx.profileId}:${itemId}`;
  switch (item.category) {
    case 'companion':
      if (await db.companions.get(id)) return false;
      await db.companions.add({ id, profileId: tx.profileId, companionId: itemId, unlockedAt: tx.now, source, affection: 0 });
      return true;
    case 'collectible':
      if (await db.collections.get(id)) return false;
      await db.collections.add({ id, profileId: tx.profileId, collectibleId: itemId, acquiredAt: tx.now, source });
      return true;
    default:
      if (await db.inventory.get(id)) return false;
      await db.inventory.add({ id, profileId: tx.profileId, itemId, category: item.category, acquiredAt: tx.now, source });
      return true;
  }
}

/** Finds the first unused numbered key for a daily-capped reward, or null when the cap is reached. */
export async function nextDailyKey(tx: GameTx, makeKey: (n: number) => string, cap: number): Promise<string | null> {
  for (let n = 0; n < cap; n++) {
    const key = makeKey(n);
    if (!(await db.rewardLedger.get(`${tx.profileId}:${key}`))) return key;
  }
  return null;
}

/** XP already earned today from capped, repeatable practice. */
export async function practiceXpToday(tx: GameTx): Promise<number> {
  const startOfDay = new Date(tx.now);
  startOfDay.setHours(0, 0, 0, 0);
  const rows = await db.rewardLedger
    .where('[profileId+createdAt]')
    .between([tx.profileId, startOfDay.getTime()], [tx.profileId, Infinity])
    .toArray();
  return rows.filter((r) => r.key.startsWith('attempt:')).reduce((s, r) => s + r.xp, 0);
}
