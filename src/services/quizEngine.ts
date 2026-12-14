import type { KanaItem, LearningItem, WordItem } from '../types/curriculum';
import type { QuestionType, QuizChoice, QuizQuestion, RomajiAssist } from '../types/quiz';
import type { RomajiMode } from '../types/settings';
import { getItem, requireItem } from '../curriculum/registry';
import { itemWeight, type ItemStats } from './srs';
import { shuffle, weightedPick, type Rng } from '../utils/random';

/**
 * Adaptive quiz builder (pure). Given the items in focus (e.g. a lesson), the
 * pool of items the learner already knows, and per-item statistics, it builds
 * a question list where:
 *  - every focus item appears at least once,
 *  - weak and due items appear more often, mastered ones less often,
 *  - no item dominates the session and weak items are capped,
 *  - distractors only come from stage-appropriate items, and grow more
 *    similar to the answer as difficulty rises.
 */

export type Difficulty = 1 | 2 | 3;

export interface BuildQuizOptions {
  /** Items that must be covered (lesson items). */
  focusItemIds: readonly string[];
  /** Other known items that may be mixed in. */
  poolItemIds: readonly string[];
  count: number;
  stats: ReadonlyMap<string, ItemStats>;
  difficulty: Difficulty;
  /** Restrict question types; defaults to every type the item supports. */
  types?: readonly QuestionType[];
  /** Share of questions about focus items when a pool exists (default 0.75). */
  focusShare?: number;
  /** Mistake-revision mode: strongly prefer weak items (capped at 60%). */
  preferWeak?: boolean;
  now: number;
  rng?: Rng;
}

export function choiceCount(difficulty: Difficulty): number {
  return difficulty === 1 ? 3 : difficulty === 2 ? 4 : 5;
}

/** Question types an item supports. */
export function supportedTypes(item: LearningItem): QuestionType[] {
  if (item.kind === 'kana') return ['kana-to-romaji', 'romaji-to-kana'];
  if (item.questionTypes) return [...item.questionTypes];
  return ['word-to-meaning', 'reading'];
}

/** Picks the sequence of item IDs for a session. */
export function selectItems(opts: BuildQuizOptions): string[] {
  const rng = opts.rng ?? Math.random;
  const focus = [...new Set(opts.focusItemIds)];
  const pool = [...new Set(opts.poolItemIds)].filter((id) => !focus.includes(id));
  const count = Math.max(1, opts.count);
  const uniqueTotal = focus.length + pool.length;
  if (uniqueTotal === 0) return [];

  // No item may take more than ~a quarter of the session (but at least 2 slots).
  const maxRepeats = Math.max(2, Math.ceil(count / Math.max(1, Math.min(uniqueTotal, 4))));
  const used = new Map<string, number>();
  const take = (id: string) => used.set(id, (used.get(id) ?? 0) + 1);
  const picks: string[] = [];

  // 1. Every focus item once (shuffled), weakest first if we must truncate.
  const orderedFocus = shuffle(focus, rng).sort(
    (a, b) => itemWeight(opts.stats.get(b), opts.now) - itemWeight(opts.stats.get(a), opts.now),
  );
  for (const id of orderedFocus.slice(0, count)) {
    picks.push(id);
    take(id);
  }

  // 2. Fill remaining slots: focus repeats vs. pool review by focusShare.
  const focusShare = pool.length === 0 ? 1 : focus.length === 0 ? 0 : (opts.focusShare ?? 0.75);
  const weakIds = new Set(
    [...focus, ...pool]
      .filter((id) => {
        const s = opts.stats.get(id);
        return s !== undefined && s.correct + s.incorrect >= 2 && s.incorrect / (s.correct + s.incorrect) >= 0.34;
      }),
  );
  const weakCap = Math.ceil(count * 0.6);
  let weakCount = picks.filter((id) => weakIds.has(id)).length;

  let guard = 0;
  while (picks.length < count && guard++ < count * 20) {
    const fromFocus = rng() < focusShare;
    const source = fromFocus ? focus : pool;
    const candidates = source.filter((id) => (used.get(id) ?? 0) < maxRepeats && (weakCount < weakCap || !weakIds.has(id)));
    if (candidates.length === 0) {
      if (source === pool && focus.some((id) => (used.get(id) ?? 0) < maxRepeats)) continue;
      if (source === focus && pool.some((id) => (used.get(id) ?? 0) < maxRepeats)) continue;
      break;
    }
    const id = weightedPick(
      candidates.map((value) => {
        let weight = itemWeight(opts.stats.get(value), opts.now);
        if (opts.preferWeak && weakIds.has(value)) weight *= 3;
        // Repeats get progressively less likely.
        weight /= 1 + (used.get(value) ?? 0);
        return { value, weight };
      }),
      rng,
    )!;
    picks.push(id);
    take(id);
    if (weakIds.has(id)) weakCount++;
  }

  return spreadOut(shuffle(picks, rng));
}

/** Reorders so the same item never appears twice in a row when avoidable. */
export function spreadOut(ids: readonly string[]): string[] {
  // Greedy: always place the most frequent remaining item that differs from
  // the previous one; ties keep the incoming (shuffled) order.
  const remaining = new Map<string, number>();
  const firstSeen = new Map<string, number>();
  ids.forEach((id, i) => {
    remaining.set(id, (remaining.get(id) ?? 0) + 1);
    if (!firstSeen.has(id)) firstSeen.set(id, i);
  });
  const out: string[] = [];
  while (out.length < ids.length) {
    const prev = out[out.length - 1];
    let best: string | undefined;
    for (const [id, n] of remaining) {
      if (n === 0 || id === prev) continue;
      if (best === undefined || n > remaining.get(best)! || (n === remaining.get(best)! && firstSeen.get(id)! < firstSeen.get(best)!)) best = id;
    }
    best ??= prev!; // only one distinct item left: repetition is unavoidable
    out.push(best);
    remaining.set(best, remaining.get(best)! - 1);
  }
  return out;
}

// ── Distractors ───────────────────────────────────────────────────────────

const vowelOf = (romaji: string) => romaji.slice(-1);

/** How confusable two kana are, 0..3. */
export function kanaSimilarity(a: KanaItem, b: KanaItem): number {
  if (a.confusables?.includes(b.id) || b.confusables?.includes(a.id)) return 3;
  if (a.baseId && a.baseId === b.baseId) return 2.5;
  if (a.row === b.row) return 2;
  if (vowelOf(a.romaji) === vowelOf(b.romaji)) return 1;
  return 0;
}

function pickDistractors<T>(
  candidates: readonly T[],
  similarity: (c: T) => number,
  needed: number,
  difficulty: Difficulty,
  rng: Rng,
): T[] {
  // Higher difficulty → strongly favour similar candidates.
  const bias = difficulty === 1 ? 0.2 : difficulty === 2 ? 1 : 2.5;
  const remaining = [...candidates];
  const chosen: T[] = [];
  while (chosen.length < needed && remaining.length > 0) {
    const pick = weightedPick(
      remaining.map((value) => ({ value, weight: 1 + similarity(value) * bias })),
      rng,
    )!;
    chosen.push(pick);
    remaining.splice(remaining.indexOf(pick), 1);
  }
  return chosen;
}

function kanaChoices(item: KanaItem, type: QuestionType, distractorPool: readonly string[], difficulty: Difficulty, rng: Rng): QuizChoice[] {
  const label = (k: KanaItem) => (type === 'kana-to-romaji' ? k.romaji : k.kana);
  // Exclude anything that would also be a correct answer (じ/ぢ "ji", お/を "o", ず/づ "zu").
  const candidates = distractorPool
    .map(getItem)
    .filter((c): c is KanaItem => c?.kind === 'kana' && c.id !== item.id && c.romaji !== item.romaji)
    // Keep yōon with yōon and single kana with single kana so answers aren't guessable by length.
    .filter((c) => (c.group === 'yoon') === (item.group === 'yoon'));
  const unique = new Map<string, KanaItem>();
  for (const c of candidates) if (!unique.has(label(c))) unique.set(label(c), c);
  const picked = pickDistractors([...unique.values()], (c) => kanaSimilarity(item, c), choiceCount(difficulty) - 1, difficulty, rng);
  return [item, ...picked].map((k) => ({ itemId: k.id, label: label(k) }));
}

function wordChoices(item: WordItem, type: QuestionType, distractorPool: readonly string[], difficulty: Difficulty, rng: Rng): QuizChoice[] {
  const needed = choiceCount(difficulty) - 1;
  const others = distractorPool
    .map(getItem)
    .filter((c): c is WordItem => c?.kind === 'word' && c.id !== item.id && !c.id.startsWith('punct-') === !item.id.startsWith('punct-'));

  if (type === 'reading') {
    const labels: string[] = [];
    for (const d of shuffle(item.readingDistractors ?? [], rng)) if (labels.length < needed) labels.push(d);
    const generic = pickDistractors(
      others.filter((o) => o.romaji !== item.romaji),
      (o) => (o.category === item.category ? 2 : 0) + (Math.abs(o.romaji.length - item.romaji.length) <= 2 ? 1 : 0),
      needed,
      difficulty,
      rng,
    ).map((o) => o.romaji);
    for (const g of generic) if (labels.length < needed && !labels.includes(g)) labels.push(g);
    return [
      { itemId: item.id, label: item.romaji },
      ...labels.map((label) => ({ itemId: `distractor:${label}`, label })),
    ];
  }

  // word-to-meaning
  const byMeaning = new Map<string, WordItem>();
  for (const o of others) if (o.meaning !== item.meaning && !byMeaning.has(o.meaning)) byMeaning.set(o.meaning, o);
  const picked = pickDistractors([...byMeaning.values()], (o) => (o.category === item.category ? 2 : 0), needed, difficulty, rng);
  return [item, ...picked].map((w) => ({ itemId: w.id, label: w.meaning }));
}

export function buildQuestion(
  item: LearningItem,
  type: QuestionType,
  distractorPool: readonly string[],
  difficulty: Difficulty,
  rng: Rng,
  index: number,
): QuizQuestion {
  const raw = item.kind === 'kana'
    ? kanaChoices(item, type, distractorPool, difficulty, rng)
    : wordChoices(item, type, distractorPool, difficulty, rng);
  const choices = shuffle(raw, rng);
  const correctIndex = choices.findIndex((c) => c.itemId === item.id);
  const prompt = type === 'romaji-to-kana' ? item.romaji : item.kana;
  const hint = type === 'word-to-meaning' ? item.romaji : undefined;
  return {
    id: `q${index}-${item.id}-${type}`,
    type,
    itemId: item.id,
    prompt,
    ...(hint ? { hint } : {}),
    choices,
    correctIndex,
  };
}

/** Chooses a question type for an item, leaning on reverse recognition as difficulty grows. */
export function chooseType(item: LearningItem, allowed: readonly QuestionType[] | undefined, difficulty: Difficulty, rng: Rng): QuestionType {
  const supported = supportedTypes(item).filter((t) => !allowed || allowed.includes(t));
  if (supported.length === 0) return supportedTypes(item)[0]!;
  if (supported.length === 1) return supported[0]!;
  const forwardShare = difficulty === 1 ? 0.7 : difficulty === 2 ? 0.55 : 0.45;
  return rng() < forwardShare ? supported[0]! : supported[1]!;
}

export function buildQuiz(opts: BuildQuizOptions): QuizQuestion[] {
  const rng = opts.rng ?? Math.random;
  const eligible = (id: string) => {
    const item = getItem(id);
    return item !== undefined && (!opts.types || supportedTypes(item).some((t) => opts.types!.includes(t)));
  };
  const focus = opts.focusItemIds.filter(eligible);
  const pool = opts.poolItemIds.filter(eligible);
  const sequence = selectItems({ ...opts, focusItemIds: focus, poolItemIds: pool, rng });
  const distractorPool = [...new Set([...focus, ...pool, ...opts.focusItemIds, ...opts.poolItemIds])];
  return sequence.map((id, i) => {
    const item = requireItem(id);
    const type = chooseType(item, opts.types, opts.difficulty, rng);
    return buildQuestion(item, type, distractorPool, opts.difficulty, rng, i);
  });
}

// ── Adaptive levels ───────────────────────────────────────────────────────

export interface LearnerSnapshot {
  /** Number of kana the learner has learned. */
  kanaLearned: number;
  /** Accuracy over recent answers (0..1), or null when there is no history. */
  recentAccuracy: number | null;
}

export function computeDifficulty(s: LearnerSnapshot): Difficulty {
  if (s.kanaLearned < 10 || (s.recentAccuracy !== null && s.recentAccuracy < 0.7)) return 1;
  if (s.kanaLearned >= 30 && (s.recentAccuracy ?? 0) >= 0.9) return 3;
  return 2;
}

/**
 * Romaji assistance fades as the learner progresses: full while learning the
 * first characters, tap-to-reveal hints after that, and Japanese-only once
 * every basic character is known and accuracy is high. Assistance can always
 * be revealed on request in the UI.
 */
export function computeRomajiAssist(mode: RomajiMode, s: LearnerSnapshot): RomajiAssist {
  if (mode === 'always') return 'full';
  if (mode === 'hint') return 'hint';
  if (mode === 'never') return 'none';
  if (s.kanaLearned < 15) return 'full';
  if (s.kanaLearned >= 46 && (s.recentAccuracy ?? 0) >= 0.85) return 'none';
  return 'hint';
}
