import { db } from '../database/db';
import { getActiveProfileId } from '../database/init';
import { emptyProgress, progressId } from '../database/repositories/progressRepository';
import { requireItem } from '../curriculum/registry';
import type { RewardSummary } from '../types/game';
import type { ReviewGrade, ReviewItemRecord } from '../types/db';
import { initialReviewState, scheduleGraded } from './srs';
import { runGameTransaction } from './gameTransaction';
import { grantReward, practiceXpToday } from '../game/rewards/rewardService';
import { REWARDS, rewardKeys } from '../game/rewards/rules';
import { createId } from '../utils/random';

export interface FlashcardReview {
  itemId: string;
  grade: ReviewGrade;
  mode: string;
  responseMs: number;
  at: number;
}

/**
 * Saves a finished flashcard session in one transaction: per-item statistics,
 * the shared spaced-repetition schedule (graded), the review history,
 * activity, streak, missions and a small capped XP reward.
 *
 * A card graded "again" and then answered later in the same session counts
 * once as a miss for its schedule: it restarts short (at most "hard").
 */
export async function saveFlashcardSession(reviews: readonly FlashcardReview[], mode: string, activeMs: number, now = Date.now()): Promise<RewardSummary> {
  if (reviews.length === 0) throw new Error('No reviews to save');
  const out = await runGameTransaction(async (tx) => {
    const byItem = new Map<string, FlashcardReview[]>();
    for (const r of reviews) byItem.set(r.itemId, [...(byItem.get(r.itemId) ?? []), r]);
    const events = [];
    let known = 0;
    for (const [itemId, list] of byItem) {
      const item = requireItem(itemId);
      const id = progressId(tx.profileId, itemId);
      const rec = (await db.characterProgress.get(id)) ?? emptyProgress(tx.profileId, itemId, item.moduleId);
      const missed = list.some((r) => r.grade === 'again');
      const final = list[list.length - 1]!.grade;
      if (missed) {
        if (rec.streak >= 2 || rec.correct >= 3) rec.lapses++;
        rec.incorrect++;
        rec.streak = 0;
      }
      if (final !== 'again') {
        rec.correct++;
        if (!missed) rec.streak++;
        known++;
      }
      rec.introducedAt ??= now;
      rec.lastAnsweredAt = now;
      const firstLearn = rec.learnedAt === undefined && final !== 'again';
      if (firstLearn) rec.learnedAt = now;
      await db.characterProgress.put(rec);
      if (firstLearn) events.push({ type: 'item_learned' as const, itemId });

      // Schedule: a miss resets first, then the final grade applies, capped at
      // "hard" so a card missed in this session comes back sooner.
      const existing = await db.reviewItems.get(id);
      let state = existing ?? { ...initialReviewState(now), dueAt: now };
      if (missed && final !== 'again') state = scheduleGraded(state, 'again', now);
      state = scheduleGraded(state, missed && final !== 'again' ? 'hard' : final, now);
      const record: ReviewItemRecord = {
        id,
        profileId: tx.profileId,
        itemId,
        createdAt: existing?.createdAt ?? now,
        box: state.box,
        dueAt: state.dueAt,
        reviewCount: state.reviewCount,
        ...(state.lastReviewedAt !== undefined ? { lastReviewedAt: state.lastReviewedAt } : {}),
      };
      await db.reviewItems.put(record);
      for (const r of list) {
        await db.reviewLog.add({ profileId: tx.profileId, itemId, at: r.at, mode: r.mode, grade: r.grade, box: record.box, responseMs: r.responseMs });
      }
    }

    await db.activityLog.add({
      profileId: tx.profileId,
      date: tx.date,
      at: now,
      type: 'flashcards',
      activeMs,
      count: byItem.size,
      label: `Flashcards: ${known}/${byItem.size} known`,
    });

    // Small practice XP, within the shared daily practice cap.
    const xp = Math.min(30, byItem.size * 2);
    const remaining = Math.max(0, REWARDS.practiceXpPerDay - (await practiceXpToday(tx)));
    if (Math.min(xp, remaining) > 0) {
      await grantReward(tx, { key: rewardKeys.attempt(`fc-${createId()}`), reason: 'Flashcard review', xp: Math.min(xp, remaining), coins: 0 });
    }
    events.push({ type: 'flashcards_completed' as const, mode, reviewed: byItem.size, known });
    return { result: null, events };
  }, { now });
  return out.summary;
}

/** Recent review history for the active profile (newest first). */
export async function recentReviews(limit = 200) {
  const profileId = getActiveProfileId();
  return db.reviewLog.where('[profileId+at]').between([profileId, 0], [profileId, Infinity]).reverse().limit(limit).toArray();
}
