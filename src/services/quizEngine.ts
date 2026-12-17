import type { KanaItem, KanjiItem, LearningItem, WordItem } from '../types/curriculum';
import type { QuestionType, QuizChoice, QuizQuestion, RomajiAssist } from '../types/quiz';
import type { RomajiMode } from '../types/settings';
import { getItem, kanaUnits, requireItem } from '../curriculum/registry';
import { allReadings, primaryReading } from '../curriculum/kanji';
import { isKanji, isKatakana } from '../utils/kana';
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
  /** Items shown in recent sessions, newest first. They are down-weighted so sessions feel fresh. */
  recentIds?: readonly string[];
  /** Prefix for question ids, so several quizzes can be concatenated safely. */
  idPrefix?: string;
  /** Attach a second-chance question to every question (asked again after a mistake). */
  retries?: boolean;
  /** What the learner can read; decides whether words appear in katakana/kanji or in hiragana. */
  knowledge?: ScriptKnowledge;
}

/** Characters the learner can read: kana units (incl. katakana, ッ, ー) and kanji. */
export interface ScriptKnowledge {
  chars: ReadonlySet<string>;
  kanji: ReadonlySet<string>;
}

/**
 * How a word should be shown to this learner. Words carry their natural
 * spelling in `written` (パン, 猫, 食べる); a learner who can't read every
 * katakana unit or kanji in it sees the hiragana form instead.
 */
export function wordSurface(word: WordItem, knowledge?: ScriptKnowledge): string {
  if (!word.written) return word.kana;
  if (!knowledge) return word.kana;
  return canRead(word.written, knowledge) ? word.written : word.kana;
}

export function canRead(text: string, knowledge: ScriptKnowledge): boolean {
  for (const ch of text) if (isKanji(ch) && !knowledge.kanji.has(ch)) return false;
  const katakana = [...text].filter((ch) => isKatakana(ch) || ch === 'ー').join('');
  if (!katakana) return true;
  return kanaUnits(katakana).every((u) => knowledge.chars.has(u) || [...u].every((c) => knowledge.chars.has(c)));
}

const kanjiMeaningKey = (k: KanjiItem) => k.meaning.split(/[;,]/)[0]!.trim().toLowerCase();

export function choiceCount(difficulty: Difficulty): number {
  return difficulty === 1 ? 3 : difficulty === 2 ? 4 : 5;
}

/** Question types an item supports. */
export function supportedTypes(item: LearningItem): QuestionType[] {
  if (item.kind === 'kana') return ['kana-to-romaji', 'romaji-to-kana'];
  if (item.kind === 'kanji') return ['kanji-meaning', 'kanji-reading', 'meaning-kanji'];
  if (item.questionTypes) return [...item.questionTypes];
  const types: QuestionType[] = ['word-to-meaning', 'reading'];
  // Richer word practice: not for sentences, rule-practice words or punctuation.
  if (item.category !== 'sentence' && item.category !== 'rule-practice' && !item.id.startsWith('punct-')) {
    types.push('meaning-to-word', 'listen');
    if (item.loanword) types.push('decode');
  }
  return types;
}

/** Picks the sequence of item IDs for a session. */
export function selectItems(opts: BuildQuizOptions): string[] {
  const rng = opts.rng ?? Math.random;
  const focus = [...new Set(opts.focusItemIds)];
  const pool = [...new Set(opts.poolItemIds)].filter((id) => !focus.includes(id));
  const count = Math.max(1, opts.count);
  const uniqueTotal = focus.length + pool.length;
  if (uniqueTotal === 0) return [];

  // Every item is used once before any is used twice (weak items may run one ahead); no item exceeds the cap
  // (2, or more only when the pool is too small to fill the session otherwise).
  const maxRepeats = Math.max(2, Math.ceil(count / uniqueTotal));
  const recent = opts.recentIds ?? [];
  const recencyFactor = (id: string) => {
    const pos = recent.indexOf(id);
    return pos < 0 ? 1 : 0.15 + 0.5 * (pos / recent.length);
  };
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

  // focusShare 1 or 0 means only that source may be asked about; the other only supplies distractors.
  const sources = focusShare >= 1 ? [focus] : focusShare <= 0 ? [pool] : [focus, pool];
  const usedCount = (id: string) => used.get(id) ?? 0;
  const extra = (id: string) => (weakIds.has(id) ? 1 : 0);
  const available = (source: readonly string[], ignoreWeakCap = false) =>
    source.filter((id) => usedCount(id) < maxRepeats + extra(id) && (ignoreWeakCap || weakCount < weakCap || !weakIds.has(id)));

  while (picks.length < count) {
    const first = sources.length === 1 || rng() < focusShare ? sources[0]! : sources[1]!;
    let open = available(first);
    if (open.length === 0) open = available(sources.flat());
    // Only weak items are left: go past their cap rather than end the session early.
    if (open.length === 0) open = available(sources.flat(), true);
    if (open.length === 0) break;
    const minUsed = Math.min(...open.map(usedCount));
    const candidates = open.filter((id) => usedCount(id) <= minUsed + extra(id));
    const id = weightedPick(
      candidates.map((value) => {
        let weight = itemWeight(opts.stats.get(value), opts.now);
        if (opts.preferWeak && weakIds.has(value)) weight *= 3;
        // Repeats get progressively less likely.
        weight /= 1 + (used.get(value) ?? 0);
        weight *= recencyFactor(value);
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
    .filter((c): c is KanaItem => c?.kind === 'kana' && c.id !== item.id && c.romaji !== item.romaji && c.moduleId === item.moduleId)
    // Keep yōon with yōon and single kana with single kana so answers aren't guessable by length.
    .filter((c) => (c.group === 'yoon') === (item.group === 'yoon'));
  const unique = new Map<string, KanaItem>();
  for (const c of candidates) if (!unique.has(label(c))) unique.set(label(c), c);
  const picked = pickDistractors([...unique.values()], (c) => kanaSimilarity(item, c), choiceCount(difficulty) - 1, difficulty, rng);
  return [item, ...picked].map((k) => ({ itemId: k.id, label: label(k) }));
}

/** "red (adj.)" and "red" count as the same meaning, so they never compete as answers. */
const baseMeaning = (w: WordItem) => w.meaning.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
const sameAnswer = (a: WordItem, b: WordItem) => a.kana === b.kana || baseMeaning(a) === baseMeaning(b);

function kanjiChoices(item: KanjiItem, type: QuestionType, distractorPool: readonly string[], difficulty: Difficulty, rng: Rng): QuizChoice[] {
  const needed = choiceCount(difficulty) - 1;
  const others = distractorPool.map(getItem).filter((c): c is KanjiItem => c?.kind === 'kanji' && c.id !== item.id);
  if (type === 'kanji-reading') {
    const mine = new Set(allReadings(item));
    const byReading = new Map<string, KanjiItem>();
    for (const o of others) {
      const label = primaryReading(o);
      if (!mine.has(label) && !byReading.has(label)) byReading.set(label, o);
    }
    const picked = pickDistractors([...byReading.values()], (o) => (o.lookalikes?.includes(item.kana) || item.lookalikes?.includes(o.kana) ? 3 : 0), needed, difficulty, rng);
    return [
      { itemId: item.id, label: primaryReading(item) },
      ...picked.map((o) => ({ itemId: o.id, label: primaryReading(o) })),
    ];
  }
  const byMeaning = new Map<string, KanjiItem>();
  for (const o of others) if (kanjiMeaningKey(o) !== kanjiMeaningKey(item) && !byMeaning.has(kanjiMeaningKey(o))) byMeaning.set(kanjiMeaningKey(o), o);
  const similar = (o: KanjiItem) =>
    (o.lookalikes?.includes(item.kana) || item.lookalikes?.includes(o.kana) ? 3 : 0) + (Math.abs(o.strokeCount - item.strokeCount) <= 1 ? 1 : 0);
  const picked = pickDistractors([...byMeaning.values()], similar, needed, difficulty, rng);
  const label = (k: KanjiItem) => (type === 'meaning-kanji' ? k.kana : k.meaning);
  return [item, ...picked].map((k) => ({ itemId: k.id, label: label(k) }));
}

function wordChoices(item: WordItem, type: QuestionType, distractorPool: readonly string[], difficulty: Difficulty, rng: Rng, knowledge?: ScriptKnowledge): QuizChoice[] {
  const surface = (w: WordItem) => wordSurface(w, knowledge);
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

  if (type === 'meaning-to-word' || type === 'listen') {
    const shared = (a: string, b: string) => [...new Set(a)].filter((ch) => b.includes(ch)).length;
    const byKana = new Map<string, WordItem>();
    for (const o of others) if (!sameAnswer(o, item) && o.romaji !== item.romaji && !byKana.has(surface(o)) && surface(o) !== surface(item)) byKana.set(surface(o), o);
    const picked = pickDistractors(
      [...byKana.values()],
      (o) => (Math.abs(o.kana.length - item.kana.length) <= 1 ? 1 : 0) + (shared(o.kana, item.kana) >= 1 ? 1 : 0) + (o.kana[0] === item.kana[0] ? 1 : 0),
      needed,
      difficulty,
      rng,
    );
    return [item, ...picked].map((w) => ({ itemId: w.id, label: surface(w) }));
  }

  // word-to-meaning, decode
  const byMeaning = new Map<string, WordItem>();
  for (const o of others) if (!sameAnswer(o, item) && !byMeaning.has(baseMeaning(o))) byMeaning.set(baseMeaning(o), o);
  const picked = pickDistractors(
    [...byMeaning.values()],
    (o) => (o.category === item.category ? 2 : 0) + (type === 'decode' && o.loanword ? 3 : 0),
    needed,
    difficulty,
    rng,
  );
  return [item, ...picked].map((w) => ({ itemId: w.id, label: w.meaning }));
}

export function buildQuestion(
  item: LearningItem,
  type: QuestionType,
  distractorPool: readonly string[],
  difficulty: Difficulty,
  rng: Rng,
  index: number,
  knowledge?: ScriptKnowledge,
): QuizQuestion {
  const raw = item.kind === 'kana'
    ? kanaChoices(item, type, distractorPool, difficulty, rng)
    : item.kind === 'kanji'
      ? kanjiChoices(item, type, distractorPool, difficulty, rng)
      : wordChoices(item, type, distractorPool, difficulty, rng, knowledge);
  const choices = shuffle(raw, rng);
  const correctIndex = choices.findIndex((c) => c.itemId === item.id);
  const shown = item.kind === 'word' ? wordSurface(item, knowledge) : item.kana;
  const prompt =
    type === 'romaji-to-kana'
      ? item.romaji
      : (type === 'meaning-to-word' && item.kind === 'word') || (type === 'meaning-kanji' && item.kind === 'kanji')
        ? item.meaning
        : type === 'listen'
          ? ''
          : shown;
  // Romaji hint for word meaning; for words shown in kanji, the kana reading is the first hint.
  const hint = type !== 'word-to-meaning' ? undefined : shown !== item.kana ? `${item.kana} · ${item.romaji}` : item.romaji;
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

const WORD_TYPE_WEIGHTS: Record<Difficulty, Partial<Record<QuestionType, number>>> = {
  1: { 'word-to-meaning': 3, reading: 2, 'meaning-to-word': 1, listen: 1, decode: 2 },
  2: { 'word-to-meaning': 2, reading: 2, 'meaning-to-word': 2, listen: 2, decode: 2 },
  3: { 'word-to-meaning': 1, reading: 2, 'meaning-to-word': 3, listen: 3, decode: 2 },
};
const KANJI_TYPE_WEIGHTS: Record<Difficulty, Partial<Record<QuestionType, number>>> = {
  1: { 'kanji-meaning': 3, 'kanji-reading': 2, 'meaning-kanji': 1 },
  2: { 'kanji-meaning': 2, 'kanji-reading': 2, 'meaning-kanji': 2 },
  3: { 'kanji-meaning': 1, 'kanji-reading': 3, 'meaning-kanji': 2 },
};

/**
 * Chooses a question type for an item. Kana lean on reverse recognition as
 * difficulty grows; words rotate through every supported type. The same type
 * is never chosen three times in a row when an alternative exists.
 */
export function chooseType(
  item: LearningItem,
  allowed: readonly QuestionType[] | undefined,
  difficulty: Difficulty,
  rng: Rng,
  recentTypes: readonly QuestionType[] = [],
): QuestionType {
  let supported = supportedTypes(item).filter((t) => !allowed || allowed.includes(t));
  if (supported.length === 0) return supportedTypes(item)[0]!;
  if (supported.length === 1) return supported[0]!;
  const last = recentTypes[recentTypes.length - 1];
  const streak = last !== undefined && recentTypes[recentTypes.length - 2] === last;
  if (streak && supported.some((t) => t !== last)) supported = supported.filter((t) => t !== last);
  if (item.kind === 'kana') {
    if (supported.length === 1) return supported[0]!;
    const forwardShare = difficulty === 1 ? 0.7 : difficulty === 2 ? 0.55 : 0.45;
    return rng() < forwardShare ? supported[0]! : supported[1]!;
  }
  return weightedPick(
    supported.map((t) => ({ value: t, weight: ((item.kind === 'kanji' ? KANJI_TYPE_WEIGHTS : WORD_TYPE_WEIGHTS)[difficulty][t] ?? 1) * (t === last ? 0.4 : 1) })),
    rng,
  )!;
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
  const prefix = opts.idPrefix ?? '';
  const typesSoFar: QuestionType[] = [];
  return sequence.map((id, i) => {
    const item = requireItem(id);
    const type = chooseType(item, opts.types, opts.difficulty, rng, typesSoFar);
    typesSoFar.push(type);
    const question = buildQuestion(item, type, distractorPool, opts.difficulty, rng, i, opts.knowledge);
    question.id = prefix + question.id;
    if (opts.retries) {
      // Second chance: a different question type when the item supports one.
      const others = opts.types ? supportedTypes(item).filter((t) => opts.types!.includes(t)) : supportedTypes(item);
      const alt = others.filter((t) => t !== type);
      const retryType = alt.length > 0 ? alt[Math.floor(rng() * alt.length)]! : type;
      const retry = buildQuestion(item, retryType, distractorPool, opts.difficulty, rng, i, opts.knowledge);
      question.retry = { ...retry, id: `${prefix}r-${retry.id}`, isRetry: true };
    }
    return question;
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
