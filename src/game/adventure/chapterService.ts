import { db } from '../../database/db';
import { CHAPTERS, getLesson } from '../../curriculum/registry';
import { isChapterComplete } from '../../services/progression';
import { grantReward, type GameTx } from '../rewards/rewardService';
import { REWARDS, rewardKeys } from '../rewards/rules';
import { MAP_COLLECTIBLES } from '../shop/catalog';

async function completedLessons(profileId: string): Promise<Set<string>> {
  const rows = await db.lessonProgress.where('[profileId+status]').equals([profileId, 'completed']).toArray();
  return new Set(rows.map((r) => r.lessonId));
}

/** Grants chapter-completion rewards for every newly finished chapter (idempotent). */
export async function checkChapterCompletion(tx: GameTx): Promise<void> {
  const completed = await completedLessons(tx.profileId);
  for (const chapter of CHAPTERS) {
    if (!isChapterComplete(chapter, completed)) continue;
    const granted = await grantReward(tx, {
      key: rewardKeys.chapter(chapter.id),
      reason: `Chapter complete: ${chapter.region}`,
      xp: chapter.reward.xp,
      coins: chapter.reward.coins,
      itemIds: chapter.reward.itemIds,
    });
    if (granted) tx.summary.chapterIds.push(chapter.id);
  }
}

export type MapCollectibleState = 'hidden' | 'available' | 'collected';

/** A map collectible appears once its lesson is completed, and can be picked up once. */
export function mapCollectibleState(
  collectibleId: string,
  completed: ReadonlySet<string>,
  owned: ReadonlySet<string>,
): MapCollectibleState {
  if (owned.has(collectibleId)) return 'collected';
  const spot = MAP_COLLECTIBLES.find((m) => m.item.id === collectibleId);
  if (!spot) return 'hidden';
  return completed.has(spot.afterLessonId) ? 'available' : 'hidden';
}

export async function collectMapItem(tx: GameTx, collectibleId: string): Promise<boolean> {
  const spot = MAP_COLLECTIBLES.find((m) => m.item.id === collectibleId);
  if (!spot) throw new Error(`Not a map collectible: ${collectibleId}`);
  const completed = await completedLessons(tx.profileId);
  if (!completed.has(spot.afterLessonId)) {
    const lesson = getLesson(spot.afterLessonId);
    throw new Error(`Complete "${lesson?.title ?? spot.afterLessonId}" to find this item.`);
  }
  return grantReward(tx, {
    key: rewardKeys.collectible(collectibleId),
    reason: `Found: ${spot.item.name}`,
    xp: REWARDS.mapCollectible.xp,
    coins: REWARDS.mapCollectible.coins,
    itemIds: [collectibleId],
  });
}
