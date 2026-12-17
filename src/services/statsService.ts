import { progressRepository } from '../database/repositories/progressRepository';
import { BASIC_KANA_IDS, BASIC_KATAKANA_IDS, KANA_ITEMS, WORD_ITEMS, getItem, kanaUnits } from '../curriculum/registry';
import type { ScriptKnowledge } from './quizEngine';
import type { ItemStats } from './srs';
import type { CharacterProgressRecord, ReviewItemRecord } from '../types/db';

/**
 * A snapshot of the learner's progress computed from IndexedDB. Used by the
 * quiz engine (difficulty, romaji fading), missions and achievements.
 */
export interface LearnerStats {
  learnedItemIds: Set<string>;
  /** Hiragana characters learned (drives difficulty and romaji fading). */
  kanaLearned: number;
  basicKanaLearned: number;
  katakanaLearned: number;
  basicKatakanaLearned: number;
  kanjiLearned: number;
  wordsLearned: number;
  /** What the learner can read, for choosing how words are displayed. */
  knowledge: ScriptKnowledge;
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
  if ([...learned].some((id) => id.startsWith('kt-rule-') && getItem(id)?.kana.includes('ッ'))) chars.add('ッ');
  if ([...learned].some((id) => id.startsWith('kt-rule-') && getItem(id)?.kana.includes('ー'))) chars.add('ー');
  return chars;
}

export function knownKanji(learned: ReadonlySet<string>): Set<string> {
  const out = new Set<string>();
  for (const id of learned) {
    const item = getItem(id);
    if (item?.kind === 'kanji') out.add(item.kana);
  }
  return out;
}

export function scriptKnowledge(learned: ReadonlySet<string>): ScriptKnowledge {
  return { chars: knownCharacters(learned), kanji: knownKanji(learned) };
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
  const hiraIds = new Set(KANA_ITEMS.filter((k) => k.moduleId === 'hiragana').map((k) => k.id));
  const kataIds = new Set(KANA_ITEMS.filter((k) => k.moduleId === 'katakana').map((k) => k.id));
  const kindOf = (id: string) => getItem(id)?.kind;
  const answered = attempts.reduce((s, a) => s + a.total, 0);
  const correct = attempts.reduce((s, a) => s + a.correct, 0);

  return {
    learnedItemIds,
    kanaLearned: [...learnedItemIds].filter((id) => hiraIds.has(id)).length,
    basicKanaLearned: [...learnedItemIds].filter((id) => BASIC_KANA_IDS.has(id)).length,
    katakanaLearned: [...learnedItemIds].filter((id) => kataIds.has(id)).length,
    basicKatakanaLearned: [...learnedItemIds].filter((id) => BASIC_KATAKANA_IDS.has(id)).length,
    kanjiLearned: [...learnedItemIds].filter((id) => kindOf(id) === 'kanji').length,
    wordsLearned: [...learnedItemIds].filter((id) => kindOf(id) === 'word' && !id.startsWith('punct-')).length,
    knowledge: scriptKnowledge(learnedItemIds),
    recentAccuracy: answered > 0 ? correct / answered : null,
    masteredItems: reviews.filter((r) => r.box >= 4).length,
    reviewsDue: reviews.filter((r) => r.dueAt <= now).length,
    readableWordIds: readableWords(learnedItemIds),
    completedLessonIds: completed,
    itemStats: buildItemStats(progress, reviews),
  };
}
