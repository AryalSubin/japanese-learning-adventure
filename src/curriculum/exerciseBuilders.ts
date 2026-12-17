import type { ChoiceExercise, ExerciseSkill, MatchExercise, MistakeExercise, OrderExercise } from '../types/exercise';
import { parseJp } from '../utils/furigana';

/** Small builders that keep exercise data short and checkable. */

type Opt = string | [text: string, why: string];
const toOptions = (opts: readonly Opt[]) => opts.map((o) => (typeof o === 'string' ? { text: o } : { text: o[0], why: o[1] }));

/** Japanese options; the first option is the answer (options are shuffled when shown). */
export function choiceJa(
  id: string,
  skill: ExerciseSkill,
  prompt: string,
  q: { jp?: string; en?: string; speaker?: string },
  options: readonly Opt[],
  explanation: string,
): ChoiceExercise {
  return { kind: 'choice', id, skill, prompt, ...q, optionsJa: true, options: toOptions(options), answer: 0, explanation };
}

/** English options; the first option is the answer. */
export function choiceEn(
  id: string,
  skill: ExerciseSkill,
  prompt: string,
  q: { jp?: string; en?: string; speaker?: string },
  options: readonly Opt[],
  explanation: string,
): ChoiceExercise {
  return { kind: 'choice', id, skill, prompt, ...q, optionsJa: false, options: toOptions(options), answer: 0, explanation };
}

export function order(id: string, en: string, tokens: readonly string[], explanation: string, alternatives?: readonly (readonly number[])[]): OrderExercise {
  return { kind: 'order', id, skill: 'order', prompt: 'Put the words in order', en, tokens, explanation, ...(alternatives ? { alternatives } : {}) };
}

/** `wrong` is the surface text of the mistaken token; the first option is the fix. */
export function mistake(id: string, jp: string, wrong: string, options: readonly string[], en: string, explanation: string): MistakeExercise {
  const wrongIndex = parseJp(jp).findIndex((t) => t.surface === wrong);
  if (wrongIndex < 0) throw new Error(`${id}: "${wrong}" is not a token of "${jp}"`);
  return { kind: 'mistake', id, skill: 'mistake', prompt: 'Find the mistake and fix it', jp, wrongIndex, options, fix: 0, en, explanation };
}

export function match(id: string, pairs: readonly [jp: string, en: string][], explanation?: string): MatchExercise {
  return { kind: 'match', id, skill: 'match', prompt: 'Match each sentence to its meaning', pairs: pairs.map(([jp, en]) => ({ jp, en })), ...(explanation ? { explanation } : {}) };
}
