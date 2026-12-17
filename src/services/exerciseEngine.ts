import type { Exercise, ExerciseAnswer, ExerciseResult, MatchExercise, MistakeExercise, OrderExercise } from '../types/exercise';
import { jpPlain, parseJp } from '../utils/furigana';
import { shuffle, type Rng } from '../utils/random';

/**
 * Pure grading for grammar and conversation exercises. Every function is
 * deterministic so it can be tested without a browser.
 */

export function gradeExercise(ex: Exercise, answer: ExerciseAnswer): ExerciseResult {
  const result = (correct: boolean, score = correct ? 1 : 0): ExerciseResult => ({ exerciseId: ex.id, correct, score });
  switch (ex.kind) {
    case 'choice':
      return result(answer.kind === 'choice' && answer.choice === ex.answer);
    case 'order':
      return result(answer.kind === 'order' && isCorrectOrder(ex, answer.order));
    case 'mistake':
      return result(answer.kind === 'mistake' && isCorrectMistake(ex, answer.tapped, answer.fix));
    case 'match': {
      if (answer.kind !== 'match') return result(false);
      const right = matchScore(ex, answer.mapping);
      return result(right === 1, right);
    }
  }
}

/** True when the arrangement spells the target sentence (or an allowed alternative). */
export function isCorrectOrder(ex: OrderExercise, order: readonly number[]): boolean {
  if (order.length !== ex.tokens.length || new Set(order).size !== order.length) return false;
  const built = order.map((i) => ex.tokens[i]).join(' ');
  const target = ex.tokens.join(' ');
  if (jpPlain(built) === jpPlain(target)) return true;
  return (ex.alternatives ?? []).some((alt) => alt.length === order.length && alt.every((v, i) => v === order[i]));
}

export function isCorrectMistake(ex: MistakeExercise, tapped: number, fix: number | null): boolean {
  return tapped === ex.wrongIndex && (fix === null || fix === ex.fix);
}

/** The sentence with the mistake corrected. */
export function correctedSentence(ex: MistakeExercise): string {
  const tokens = parseJp(ex.jp).map((t) => t.surface);
  const fixed = parseJp(ex.options[ex.fix]!).map((t) => t.surface).join('');
  tokens[ex.wrongIndex] = fixed;
  return tokens.join('');
}

/** Share of pairs matched correctly; mapping[i] = index of the English chosen for Japanese i. */
export function matchScore(ex: MatchExercise, mapping: readonly number[]): number {
  if (ex.pairs.length === 0) return 0;
  let right = 0;
  ex.pairs.forEach((_, i) => {
    if (mapping[i] === i) right++;
  });
  return right / ex.pairs.length;
}

/** Order tokens shuffled so the answer is never shown already solved. */
export function scrambledOrder(ex: OrderExercise, rng: Rng = Math.random): number[] {
  const idx = ex.tokens.map((_, i) => i);
  if (idx.length < 2) return idx;
  for (let attempt = 0; attempt < 8; attempt++) {
    const s = shuffle(idx, rng);
    if (!isCorrectOrder(ex, s)) return s;
  }
  return [...idx].reverse();
}

/** A session's score; at least 70% clears a grammar lesson or conversation. */
export const EXERCISE_PASS = 0.7;
export function sessionAccuracy(results: readonly ExerciseResult[]): number {
  if (results.length === 0) return 0;
  return results.reduce((s, r) => s + r.score, 0) / results.length;
}

/**
 * Validates exercise data: answers in range, blanks present where needed,
 * mistake index inside the sentence. Used by tests to keep content sound.
 */
export function validateExercise(ex: Exercise): string[] {
  const errors: string[] = [];
  switch (ex.kind) {
    case 'choice': {
      if (ex.answer < 0 || ex.answer >= ex.options.length) errors.push(`${ex.id}: answer out of range`);
      const texts = ex.options.map((o) => (ex.optionsJa ? jpPlain(o.text) : o.text.trim().toLowerCase()));
      if (new Set(texts).size !== texts.length) errors.push(`${ex.id}: duplicate options`);
      if ((ex.skill === 'particle' || ex.skill === 'word') && !ex.jp?.includes('＿')) errors.push(`${ex.id}: fill-in without a blank`);
      if (!ex.explanation) errors.push(`${ex.id}: no explanation`);
      break;
    }
    case 'order':
      if (ex.tokens.length < 3) errors.push(`${ex.id}: too few tokens`);
      if (new Set(ex.tokens).size !== ex.tokens.length && !ex.alternatives) {
        // Repeated tokens are fine: any order with the same text is accepted.
      }
      break;
    case 'mistake': {
      const n = parseJp(ex.jp).length;
      if (ex.wrongIndex < 0 || ex.wrongIndex >= n) errors.push(`${ex.id}: wrongIndex out of range`);
      if (ex.fix < 0 || ex.fix >= ex.options.length) errors.push(`${ex.id}: fix out of range`);
      const wrong = parseJp(ex.jp)[ex.wrongIndex]?.surface;
      if (wrong && jpPlain(ex.options[ex.fix]!) === wrong) errors.push(`${ex.id}: the fix equals the mistake`);
      break;
    }
    case 'match':
      if (ex.pairs.length < 2) errors.push(`${ex.id}: too few pairs`);
      if (new Set(ex.pairs.map((p) => p.en)).size !== ex.pairs.length) errors.push(`${ex.id}: duplicate meanings`);
      break;
  }
  return errors;
}
