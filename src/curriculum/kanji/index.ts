import type { Chapter, CurriculumModule, KanjiItem, KanjiReading, Lesson } from '../../types/curriculum';
import { kanaToRomaji, toHiragana } from '../../utils/kana';
import { KANJI_PACKS, type KanjiSource } from './data';
import { KANJI_STROKE_DATA } from './strokeData.generated';

/**
 * Kanji course: 50 beginner kanji in ten packs of five. Each kanji lesson
 * teaches meaning, readings, components and stroke order, then the quiz checks
 * meaning and reading. Vocabulary using the kanji lives in the vocabulary
 * module; `wordIds` is filled in by the registry from each word's `written` form.
 */

const reading = (x: string | KanjiReading): KanjiReading => (typeof x === 'string' ? { kana: x } : x);

/** The reading shown first: the native (kun) reading if it stands alone, else the first on'yomi in hiragana. */
export function primaryReading(k: Pick<KanjiItem, 'kunyomi' | 'onyomi'>): string {
  const kun = k.kunyomi.find((r) => !r.okurigana) ?? k.kunyomi[0];
  if (kun) return kun.kana + (kun.okurigana ?? '');
  return toHiragana(k.onyomi[0]?.kana ?? '');
}

/** Every reading in hiragana, for answer checking. */
export function allReadings(k: Pick<KanjiItem, 'kunyomi' | 'onyomi'>): string[] {
  return [...k.kunyomi.map((r) => r.kana + (r.okurigana ?? '')), ...k.onyomi.map((r) => toHiragana(r.kana))];
}

function toItem(src: KanjiSource): KanjiItem {
  const strokes = KANJI_STROKE_DATA[src.char];
  if (!strokes) throw new Error(`No stroke data for kanji ${src.char}`);
  const base = {
    kunyomi: src.kun.map(reading),
    onyomi: src.on.map(reading),
  };
  const primary = primaryReading(base);
  return {
    kind: 'kanji',
    id: `kanji-${src.char}`,
    moduleId: 'kanji',
    kana: src.char,
    romaji: kanaToRomaji(primary),
    speech: primary,
    meaning: src.meaning,
    ...base,
    strokeCount: strokes.strokes.length,
    components: src.components,
    mnemonic: src.mnemonic,
    ...(src.origin ? { origin: src.origin } : {}),
    ...(src.readingNote ? { readingNote: src.readingNote } : {}),
    wordIds: [],
    examples: src.examples.map(([ja, en]) => ({ ja, en })),
    ...(src.lookalikes ? { lookalikes: src.lookalikes } : {}),
  };
}

export const KANJI_LIST: readonly KanjiItem[] = KANJI_PACKS.flatMap((p) => p.kanji.map(toItem));

const CHAPTER_DEFS = [
  { id: 'kj1-shrine', title: 'Nature kanji', region: 'Sun Shrine', regionJa: 'ひのやしろ', packs: ['kj-p1', 'kj-p2'],
    description: 'Pictures that became characters: sun, moon, mountain, river and the five elements of the week.' },
  { id: 'kj2-abacus', title: 'Numbers and places', region: 'Abacus Bridge', regionJa: 'そろばんばし', packs: ['kj-p3', 'kj-p4', 'kj-p5'],
    description: 'Count from one to ten, then say where things are: big, small, inside, above and below.' },
  { id: 'kj3-school', title: 'School, animals and time', region: 'Lantern School', regionJa: 'ちょうちんがっこう', packs: ['kj-p6', 'kj-p7', 'kj-p8'],
    description: 'Kanji for school life, favourite animals and telling the time.' },
  { id: 'kj4-teahouse', title: 'People and actions', region: 'Teahouse Lane', regionJa: 'ちゃみせどおり', packs: ['kj-p9', 'kj-p10'],
    description: 'Friends, names and faces — then eat, drink, see, go and come.' },
] as const;

const lessons: Lesson[] = [];
const chapters: Chapter[] = CHAPTER_DEFS.map((def, i) => {
  const lessonIds: string[] = [];
  const chapterKanji: string[] = [];
  for (const packId of def.packs) {
    const pack = KANJI_PACKS.find((p) => p.id === packId)!;
    const itemIds = pack.kanji.map((k) => `kanji-${k.char}`);
    chapterKanji.push(...itemIds);
    lessons.push({
      id: pack.id, moduleId: 'kanji', chapterId: def.id, type: 'kanji',
      title: pack.title, summary: pack.summary, itemIds,
    });
    lessonIds.push(pack.id);
  }
  const reviewId = `${def.id}-review`;
  lessons.push({
    id: reviewId, moduleId: 'kanji', chapterId: def.id, type: 'review',
    title: 'Kanji review', summary: `All ${chapterKanji.length} kanji of this chapter: meanings and readings.`,
    itemIds: chapterKanji,
  });
  lessonIds.push(reviewId);
  return {
    id: def.id, order: 20 + i, moduleId: 'kanji', title: def.title, region: def.region, regionJa: def.regionJa,
    theme: 'temple', description: def.description, lessonIds,
    reward: { xp: 300, coins: 150, itemIds: [] },
  };
});

export const kanjiModule: CurriculumModule = {
  id: 'kanji',
  title: 'Kanji',
  trackLabel: 'Kanji',
  description: 'Your first 50 kanji: meanings, readings, parts and stroke order, always learned together with real words.',
  items: KANJI_LIST,
  lessons,
  chapters,
  quiz: { lessonQuestionCount: 12, passThreshold: 0.8, reviewMixRatio: 0.25 },
  revision: { sessionSize: 15 },
  requires: ['hiragana'],
  unlockAfter: ['ch4-mountain-of-echoes'],
};
