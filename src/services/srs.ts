import { DAY, MINUTE } from '../utils/date';

/**
 * Leitner-inspired spaced repetition (pure functions, no storage).
 *
 *   box 0  new / just failed     → review in 10 minutes
 *   box 1  correct once          → 1 day
 *   box 2                        → 3 days
 *   box 3                        → 7 days
 *   box 4                        → 14 days
 *   box 5  mastered              → 30 days
 *
 * A mistake drops a well-known item to box 1 and anything else to box 0, and
 * schedules it again within minutes. Correct answers only promote an item
 * when it was actually due, so cramming the same character repeatedly in one
 * day cannot fake long-term mastery.
 */
export const MAX_BOX = 5;
export const BOX_INTERVALS: readonly number[] = [10 * MINUTE, DAY, 3 * DAY, 7 * DAY, 14 * DAY, 30 * DAY];
export const RELEARN_DELAY = 5 * MINUTE;

export const MASTERY_LABELS = ['New', 'Learning', 'Familiar', 'Good', 'Strong', 'Mastered'] as const;
export type MasteryLabel = (typeof MASTERY_LABELS)[number];

export interface ReviewState {
  box: number;
  dueAt: number;
  reviewCount: number;
  lastReviewedAt?: number;
}

export function initialReviewState(now: number): ReviewState {
  return { box: 0, dueAt: now + BOX_INTERVALS[0]!, reviewCount: 0 };
}

export function isDue(state: Pick<ReviewState, 'dueAt'>, now: number): boolean {
  return state.dueAt <= now;
}

/** Applies one review outcome (the aggregate for an item within a session). */
export function scheduleReview(prev: ReviewState, correct: boolean, now: number): ReviewState {
  const reviewCount = prev.reviewCount + 1;
  if (!correct) {
    const box = prev.box >= 3 ? 1 : 0;
    return { box, dueAt: now + RELEARN_DELAY, reviewCount, lastReviewedAt: now };
  }
  if (!isDue(prev, now) && prev.box > 0) {
    // Early correct review: keep the schedule, just record it.
    return { ...prev, reviewCount, lastReviewedAt: now };
  }
  const box = Math.min(MAX_BOX, prev.box + 1);
  return { box, dueAt: now + BOX_INTERVALS[box]!, reviewCount, lastReviewedAt: now };
}

export function masteryLabel(box: number | undefined): MasteryLabel {
  return MASTERY_LABELS[Math.max(0, Math.min(MAX_BOX, box ?? 0))]!;
}

export interface ItemStats {
  itemId: string;
  correct: number;
  incorrect: number;
  lapses: number;
  box?: number;
  dueAt?: number;
}

/** Smoothed error rate: unseen items count as 50%, and evidence pulls it toward reality. */
export function errorRate(s: Pick<ItemStats, 'correct' | 'incorrect'>): number {
  return (s.incorrect + 1) / (s.correct + s.incorrect + 2);
}

/**
 * Selection weight for adaptive practice: weak and due items appear more
 * often, mastered ones less often, but nothing ever drops to zero.
 */
export function itemWeight(s: ItemStats | undefined, now: number): number {
  if (!s || s.correct + s.incorrect === 0) return 1.2;
  const box = s.box ?? 0;
  let w = 0.5 + errorRate(s) * 3 + Math.min(s.lapses, 5) * 0.3;
  if (s.dueAt !== undefined && s.dueAt <= now) w += 1;
  if (box >= 4 && errorRate(s) < 0.25) w *= 0.4;
  return w;
}

/** Revision priority: due items first, then the most error-prone. */
export function revisionPriority(s: ItemStats, now: number): number {
  const due = s.dueAt !== undefined && s.dueAt <= now;
  const overdueDays = due && s.dueAt !== undefined ? (now - s.dueAt) / DAY : 0;
  return (due ? 10 : 0) + Math.min(overdueDays, 10) * 0.3 + errorRate(s) * 4 + Math.min(s.lapses, 5) * 0.5 - (s.box ?? 0) * 0.3;
}
