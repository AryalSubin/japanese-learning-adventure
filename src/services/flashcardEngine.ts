import type { KanjiItem, LearningItem, WordCategory, WordItem } from '../types/curriculum';
import { getItem, KANJI_ITEMS, WORD_ITEMS } from '../curriculum/registry';
import { allReadings, primaryReading } from '../curriculum/kanji';
import { wordSurface, type ScriptKnowledge } from './quizEngine';
import { bucketFor, itemWeight, type Grade, type ItemStats } from './srs';
import { canonicalRomaji, isAllKatakana, kanaToRomaji, typedAnswerMatches } from '../utils/kana';
import { shuffle, type Rng } from '../utils/random';

/**
 * Flashcards (pure). A deck is built from a mode and an optional category;
 * each card knows how to show its front, its back and how to check a typed or
 * chosen answer. Reviews share the item's spaced-repetition schedule with
 * quizzes, so practice anywhere counts everywhere.
 */

export type FlashcardMode = 'jp-meaning' | 'en-jp' | 'romaji-jp' | 'katakana' | 'kanji' | 'listening' | 'mixed';
export type AnswerStyle = 'reveal' | 'choose' | 'type';

export const FLASHCARD_MODES: readonly { id: FlashcardMode; title: string; ja: string; description: string; styles: readonly AnswerStyle[] }[] = [
  { id: 'jp-meaning', title: 'Japanese → meaning', ja: 'いみ', description: 'See the word, recall what it means.', styles: ['reveal', 'choose', 'type'] },
  { id: 'en-jp', title: 'English → Japanese', ja: 'にほんご', description: 'See the meaning, recall the Japanese.', styles: ['reveal', 'choose', 'type'] },
  { id: 'romaji-jp', title: 'Romaji → Japanese', ja: 'もじ', description: 'Read romaji, pick or type the Japanese spelling.', styles: ['choose', 'type', 'reveal'] },
  { id: 'katakana', title: 'Katakana words', ja: 'カタカナ', description: 'Loanwords and names, in katakana.', styles: ['reveal', 'choose', 'type'] },
  { id: 'kanji', title: 'Kanji', ja: 'かんじ', description: 'Meaning and readings of each kanji, starting with the first pack.', styles: ['reveal', 'choose', 'type'] },
  { id: 'listening', title: 'Listening', ja: 'きく', description: 'Hear the word in a Japanese voice, recall it.', styles: ['choose', 'reveal', 'type'] },
  { id: 'mixed', title: 'Mixed review', ja: 'まぜる', description: 'A bit of everything, due cards first.', styles: ['reveal', 'choose', 'type'] },
];

export const FLASHCARD_CATEGORIES: readonly { id: WordCategory; title: string; ja: string }[] = [
  { id: 'animals', title: 'Animals', ja: 'どうぶつ' },
  { id: 'food', title: 'Food & drinks', ja: 'たべもの' },
  { id: 'family', title: 'Family', ja: 'かぞく' },
  { id: 'people', title: 'People', ja: 'ひと' },
  { id: 'greeting', title: 'Greetings', ja: 'あいさつ' },
  { id: 'numbers', title: 'Numbers', ja: 'かず' },
  { id: 'colors', title: 'Colours', ja: 'いろ' },
  { id: 'places', title: 'Places', ja: 'ばしょ' },
  { id: 'transport', title: 'Transport', ja: 'のりもの' },
  { id: 'school', title: 'School', ja: 'がっこう' },
  { id: 'work', title: 'Work', ja: 'しごと' },
  { id: 'shopping', title: 'Shopping', ja: 'かいもの' },
  { id: 'daily', title: 'Daily activities', ja: 'まいにち' },
  { id: 'time', title: 'Time & dates', ja: 'じかん' },
  { id: 'nature', title: 'Nature', ja: 'しぜん' },
  { id: 'weather', title: 'Weather', ja: 'てんき' },
  { id: 'emotions', title: 'Feelings', ja: 'きもち' },
  { id: 'hobbies', title: 'Hobbies', ja: 'しゅみ' },
  { id: 'technology', title: 'Technology', ja: 'テクノロジー' },
  { id: 'travel', title: 'Travel', ja: 'りょこう' },
];

/** A card's front face. */
export type CardFront =
  | { kind: 'jp'; text: string; reading?: string }
  | { kind: 'en'; text: string }
  | { kind: 'romaji'; text: string }
  | { kind: 'audio'; speech: string };

export interface CardBack {
  /** As shown in Japanese (natural spelling the learner can read). */
  jp: string;
  /** Kana reading (furigana) when `jp` contains kanji or differs from the kana. */
  reading?: string;
  romaji: string;
  meaning: string;
  note?: string;
  example?: { ja: string; en: string };
}

export interface Flashcard {
  id: string;
  itemId: string;
  /** The concrete mode of this card (mixed decks resolve each card). */
  mode: Exclude<FlashcardMode, 'mixed'>;
  front: CardFront;
  back: CardBack;
  speech: string;
  /** Multiple-choice options (labels); index of the right one. */
  choices: string[];
  correctIndex: number;
  /** What the learner should type. */
  typePrompt: string;
  /** Answers accepted when typing (compared leniently). */
  accepted: string[];
  /** Whether the expected typed answer is English (meanings) or Japanese/romaji. */
  typeLanguage: 'en' | 'ja';
}

export const isCardWord = (w: WordItem) =>
  w.category !== 'sentence' && w.category !== 'rule-practice' && !w.id.startsWith('punct-') && w.moduleId === 'vocabulary';

/** Items a mode can draw from, optionally limited to one category. */
export function candidateItems(mode: FlashcardMode, category?: WordCategory, knowledge?: ScriptKnowledge, studiedKanji?: ReadonlySet<string>): LearningItem[] {
  const words = WORD_ITEMS.filter(isCardWord).filter((w) => !category || w.category === category);
  switch (mode) {
    case 'katakana':
      // Only words really written in katakana (not loanwords spelled with kanji, like 任天堂).
      return words.filter((w) => !!w.written && isAllKatakana(w.written));
    case 'kanji':
      // Every kanji is available; ones you have studied come back on schedule,
      // new ones arrive in curriculum order (see buildDeck).
      return [...KANJI_ITEMS];
    case 'mixed':
      return [...words, ...KANJI_ITEMS.filter((k) => studiedKanji?.has(k.id) || knowledge?.kanji.has(k.kana))];
    default:
      return words;
  }
}

/** Meaning alternatives a learner may type: "to eat", "eat"; "sun; day" → sun, day. */
export function meaningAnswers(meaning: string): string[] {
  const base = meaning.replace(/\([^)]*\)/g, ' ');
  const parts = base.split(/[;,/]| or /).map((p) => p.trim().toLowerCase()).filter(Boolean);
  const out = new Set<string>();
  for (const p of parts) {
    out.add(p);
    out.add(p.replace(/^(to|a|an|the) /, ''));
  }
  return [...out].filter(Boolean);
}

const normEn = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(to|a|an|the) /, '');

/** Checks a typed answer against a card. Lenient on case, spacing, macrons and long-vowel spelling. */
export function checkTyped(card: Flashcard, typed: string): boolean {
  const t = typed.trim();
  if (!t) return false;
  if (card.typeLanguage === 'en') {
    const n = normEn(t);
    return card.accepted.some((a) => normEn(a) === n);
  }
  return typedAnswerMatches(t, ...card.accepted);
}

export interface BuildDeckOptions {
  mode: FlashcardMode;
  category?: WordCategory | undefined;
  size: number;
  stats: ReadonlyMap<string, ItemStats>;
  now: number;
  knowledge?: ScriptKnowledge | undefined;
  /** Kanji item IDs the learner has studied (kanji decks only use these). */
  studiedKanji?: ReadonlySet<string> | undefined;
  /** Limit to specific items (e.g. "review missed"). */
  onlyItemIds?: readonly string[] | undefined;
  rng?: Rng;
  /** Maximum number of never-seen cards to add (default: a third of the deck). */
  maxNew?: number;
}

/**
 * Picks cards: due first, then struggling, then a few new ones, then the rest
 * by weight. New cards are capped so a session never floods the learner.
 */
export function buildDeck(opts: BuildDeckOptions): Flashcard[] {
  const rng = opts.rng ?? Math.random;
  const pool = opts.onlyItemIds
    ? opts.onlyItemIds.map(getItem).filter((i): i is LearningItem => !!i)
    : candidateItems(opts.mode, opts.category, opts.knowledge, opts.studiedKanji);
  const seen = (i: LearningItem) => opts.stats.has(i.id);
  const due = pool.filter((i) => seen(i) && (opts.stats.get(i.id)?.dueAt ?? Infinity) <= opts.now);
  const weak = pool.filter((i) => seen(i) && !due.includes(i)).sort((a, b) => itemWeight(opts.stats.get(b.id), opts.now) - itemWeight(opts.stats.get(a.id), opts.now));
  // New kanji follow the curriculum (日月人山川 first); new words are mixed up.
  const fresh = opts.mode === 'kanji' ? pool.filter((i) => !seen(i)) : shuffle(pool.filter((i) => !seen(i)), rng);
  const maxNew = opts.onlyItemIds ? Infinity : (opts.maxNew ?? Math.max(3, Math.ceil(opts.size / 3)));

  const picked: LearningItem[] = [];
  const add = (list: readonly LearningItem[], limit = Infinity) => {
    let n = 0;
    for (const i of list) {
      if (picked.length >= opts.size || n >= limit) break;
      if (!picked.includes(i)) {
        picked.push(i);
        n++;
      }
    }
  };
  add(shuffle(due, rng));
  add(fresh, maxNew);
  add(weak);
  add(fresh);
  const cards = shuffle(picked, rng).map((item, i) => makeCard(item, resolveMode(opts.mode, item, rng), pool, opts.knowledge, rng, i));
  return cards;
}

function resolveMode(mode: FlashcardMode, item: LearningItem, rng: Rng): Exclude<FlashcardMode, 'mixed'> {
  if (item.kind === 'kanji') return 'kanji';
  if (mode !== 'mixed') return mode;
  const options: Exclude<FlashcardMode, 'mixed'>[] = ['jp-meaning', 'jp-meaning', 'en-jp', 'romaji-jp', 'listening'];
  return options[Math.floor(rng() * options.length)]!;
}

function makeCard(item: LearningItem, mode: Exclude<FlashcardMode, 'mixed'>, pool: readonly LearningItem[], knowledge: ScriptKnowledge | undefined, rng: Rng, index: number): Flashcard {
  if (item.kind === 'kanji') return kanjiCard(item, pool, rng, index);
  if (item.kind !== 'word') throw new Error('Flashcards support words and kanji');
  const word = item;
  // Katakana decks always show katakana: that is what they practise.
  const surface = mode === 'katakana' && word.written ? word.written : wordSurface(word, knowledge);
  const reading = surface !== word.kana ? word.kana : undefined;
  const back: CardBack = {
    jp: surface,
    ...(reading ? { reading } : {}),
    romaji: word.romaji,
    meaning: word.meaning,
    ...(word.note ? { note: word.note } : {}),
    ...(word.example ? { example: word.example } : {}),
  };
  const others = pool.filter((o): o is WordItem => o.kind === 'word' && o.id !== word.id && o.meaning !== word.meaning && o.kana !== word.kana);
  const distractors = shuffle(others, rng)
    .sort((a, b) => Number(b.category === word.category) - Number(a.category === word.category))
    .slice(0, 3);
  const surfaceOf = (w: WordItem) => (mode === 'katakana' && w.written ? w.written : wordSurface(w, knowledge));
  const jpAnswers = [...new Set([word.kana, surface, word.written ?? word.kana, word.romaji])];
  const base = { id: `fc${index}-${word.id}`, itemId: word.id, mode, back, speech: word.speech ?? word.kana };

  if (mode === 'jp-meaning' || mode === 'katakana') {
    const labels = [word.meaning, ...distractors.map((d) => d.meaning)];
    const order = shuffle(labels.map((_, i) => i), rng);
    return {
      ...base,
      front: { kind: 'jp', text: surface, ...(reading ? { reading } : {}) },
      choices: order.map((i) => labels[i]!),
      correctIndex: order.indexOf(0),
      typePrompt: 'Type the meaning in English',
      accepted: meaningAnswers(word.meaning),
      typeLanguage: 'en',
    };
  }
  const labels = [surface, ...distractors.map(surfaceOf)];
  const order = shuffle(labels.map((_, i) => i), rng);
  const front: CardFront =
    mode === 'en-jp' ? { kind: 'en', text: word.meaning } : mode === 'romaji-jp' ? { kind: 'romaji', text: word.romaji } : { kind: 'audio', speech: word.speech ?? word.kana };
  return {
    ...base,
    front,
    choices: order.map((i) => labels[i]!),
    correctIndex: order.indexOf(0),
    typePrompt: mode === 'romaji-jp' ? 'Type it in kana (or use a Japanese keyboard)' : 'Type it in kana or romaji',
    accepted: mode === 'romaji-jp' ? jpAnswers.filter((a) => a !== word.romaji) : jpAnswers,
    typeLanguage: 'ja',
  };
}

function kanjiCard(k: KanjiItem, pool: readonly LearningItem[], rng: Rng, index: number): Flashcard {
  const others = shuffle(
    (pool.some((p) => p.kind === 'kanji') ? pool : KANJI_ITEMS).filter((o): o is KanjiItem => o.kind === 'kanji' && o.id !== k.id && o.meaning !== k.meaning),
    rng,
  ).slice(0, 3);
  const labels = [k.meaning, ...others.map((o) => o.meaning)];
  const order = shuffle(labels.map((_, i) => i), rng);
  const readings = allReadings(k);
  return {
    id: `fc${index}-${k.id}`,
    itemId: k.id,
    mode: 'kanji',
    front: { kind: 'jp', text: k.kana },
    back: {
      jp: k.kana,
      reading: readings.join('・'),
      romaji: readings.map((r) => kanaToRomaji(r)).join(', '),
      meaning: k.meaning,
      ...(k.readingNote ? { note: k.readingNote } : {}),
      ...(k.examples[0] ? { example: k.examples[0] } : {}),
    },
    speech: primaryReading(k),
    choices: order.map((i) => labels[i]!),
    correctIndex: order.indexOf(0),
    typePrompt: 'Type its meaning in English, or a reading in kana/romaji',
    accepted: [...meaningAnswers(k.meaning), ...readings, ...readings.map((r) => canonicalRomaji(r))],
    typeLanguage: 'en',
  };
}

/** Kanji cards accept either the meaning (English) or any reading. */
export function checkTypedAny(card: Flashcard, typed: string): boolean {
  if (checkTyped(card, typed)) return true;
  if (card.mode === 'kanji') return typedAnswerMatches(typed, ...card.accepted.filter((a) => /[\u3040-\u30ff]/.test(a)));
  return false;
}

/** Automatic grade for chosen/typed answers: wrong → again, slow or hinted → hard, otherwise good. */
export function autoGrade(correct: boolean, responseMs: number, usedHint: boolean): Grade {
  if (!correct) return 'again';
  if (usedHint || responseMs > 9000) return 'hard';
  return 'good';
}

/** Where a missed card goes back into the session queue (a few cards later). */
export function requeuePosition(currentIndex: number, queueLength: number): number {
  return Math.min(queueLength, currentIndex + 4);
}

export interface DeckSummary {
  total: number;
  new: number;
  learning: number;
  reviewing: number;
  mastered: number;
  due: number;
}

/** Counts of an item set by learning state, for category and mode overviews. */
export function summarize(items: readonly LearningItem[], stats: ReadonlyMap<string, ItemStats>, now: number): DeckSummary {
  const s: DeckSummary = { total: items.length, new: 0, learning: 0, reviewing: 0, mastered: 0, due: 0 };
  for (const i of items) {
    const st = stats.get(i.id);
    s[bucketFor(st?.box)]++;
    if (st?.dueAt !== undefined && st.dueAt <= now) s.due++;
  }
  return s;
}
