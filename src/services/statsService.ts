import { progressRepository } from '../database/repositories/progressRepository';
import { BASIC_KANA_IDS, KANA_ITEMS, WORD_ITEMS, getItem, kanaUnits } from '../curriculum/registry';
import type { ItemStats } from './srs';
import type { CharacterProgressRecord, ReviewItemRecord } from '../types/db';

/**
 * A snapshot of the learner's progress computed from IndexedDB. Used by the
 * quiz engine (difficulty, romaji fading), missions and achievements.
 */
export interface LearnerStats {
  learnedItemIds: Set<string>;
  kanaLearned: number;
  basicKanaLearned: number;
  wordsLearned: number;
  /** Accuracy over the most recent quizzes, or null with no history. */
  recentAccuracy: number | null;
  /** Items in Leitner box 4 or 5. */
  masteredItems: number;
  reviewsDue: number;
  /** Words the learner can read with the characters they know. */
  readableWordIds: string[];
  completedLessonIds: Set<string>;
  itemStats: Map<string, ItemStats>;
}

export function buildItemStats(progress: readonly CharacterProgressRecord[], reviews: readonly ReviewItemRecord[]): Map<string, ItemStats> {
  const reviewById = new Map(reviews.map((r) => [r.itemId, r]));
  const map = new Map<string, ItemStats>();
  for (const p of progress) {
    const r = reviewById.get(p.itemId);
    map.set(p.itemId, {
      itemId: p.itemId,
      correct: p.correct,
      incorrect: p.incorrect,
      lapses: p.lapses,
      ...(r ? { box: r.box, dueAt: r.dueAt } : {}),
    });
  }
  return map;
}

/** Kana units the learner can read: learned kana, plus っ and ー once their rule lessons are passed. */
export function knownCharacters(learned: ReadonlySet<string>): Set<string> {
  const chars = new Set<string>();
  for (const id of learned) {
    const item = getItem(id);
    if (item?.kind === 'kana') chars.add(item.kana);
  }
  if (learned.has('rule-kitte')) chars.add('っ');
  if (learned.has('punct-chouonpu')) chars.add('ー');
  return chars;
}

export function readableWords(learned: ReadonlySet<string>): string[] {
  const chars = knownCharacters(learned);
  return WORD_ITEMS.filter(
    (w) => !w.id.startsWith('punct-') && kanaUnits(w.kana).every((unit) => chars.has(unit)),
  ).map((w) => w.id);
}

export async function loadLearnerStats(profileId: string, now: number = Date.now()): Promise<LearnerStats> {
  const [progress, reviews, completed, attempts] = await Promise.all([
    progressRepository.allCharacterProgress(profileId),
    progressRepository.allReviewItems(profileId),
    progressRepository.completedLessonIds(profileId),
    progressRepository.recentQuizAttempts(profileId, 10),
  ]);
  const learnedItemIds = new Set(progress.filter((p) => p.learnedAt !== undefined).map((p) => p.itemId));
  const kanaIds = new Set(KANA_ITEMS.map((k) => k.id));
  const answered = attempts.reduce((s, a) => s + a.total, 0);
  const correct = attempts.reduce((s, a) => s + a.correct, 0);

  return {
    learnedItemIds,
    kanaLearned: [...learnedItemIds].filter((id) => kanaIds.has(id)).length,
    basicKanaLearned: [...learnedItemIds].filter((id) => BASIC_KANA_IDS.has(id)).length,
    wordsLearned: [...learnedItemIds].filter((id) => !kanaIds.has(id)).length,
    recentAccuracy: answered > 0 ? correct / answered : null,
    masteredItems: reviews.filter((r) => r.box >= 4).length,
    reviewsDue: reviews.filter((r) => r.dueAt <= now).length,
    readableWordIds: readableWords(learnedItemIds),
    completedLessonIds: completed,
    itemStats: buildItemStats(progress, reviews),
  };
}
