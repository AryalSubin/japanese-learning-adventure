import type { Chapter, CurriculumModule, KanaItem, KanjiItem, Lesson, LearningItem, ModuleId, WordItem } from '../types/curriculum';
import { hiraganaModule } from './hiragana';
import { vocabularyModule } from './vocabulary/beginner';
import { katakanaModule } from './katakana';
import { kanjiModule } from './kanji';
import { grammarModule } from './grammar';

/**
 * Central lookup over all curriculum modules. Engines (quiz, revision,
 * progression, adventure) depend on this registry, never on a specific
 * module, so new modules (katakana, kanji…) only need to be added here.
 */
export const MODULES: readonly CurriculumModule[] = [hiraganaModule, vocabularyModule, katakanaModule, kanjiModule, grammarModule];

const itemMap = new Map<string, LearningItem>();
const lessonMap = new Map<string, Lesson>();
const chapterMap = new Map<string, Chapter>();
const lessonModule = new Map<string, CurriculumModule>();

for (const mod of MODULES) {
  for (const item of mod.items) {
    if (itemMap.has(item.id)) throw new Error(`Duplicate curriculum item id: ${item.id}`);
    itemMap.set(item.id, item);
  }
  for (const lesson of mod.lessons) {
    if (lessonMap.has(lesson.id)) throw new Error(`Duplicate lesson id: ${lesson.id}`);
    lessonMap.set(lesson.id, lesson);
    lessonModule.set(lesson.id, mod);
  }
  for (const chapter of mod.chapters) chapterMap.set(chapter.id, chapter);
}

/** Chapters in adventure order across all modules. */
export const CHAPTERS: readonly Chapter[] = [...chapterMap.values()].sort((a, b) => a.order - b.order);

/** Every lesson in course order (chapter order, then lesson order). */
export const LESSONS_IN_ORDER: readonly Lesson[] = CHAPTERS.flatMap((c) =>
  c.lessonIds.map((id) => {
    const lesson = lessonMap.get(id);
    if (!lesson) throw new Error(`Chapter ${c.id} references missing lesson ${id}`);
    return lesson;
  }),
);

export const ALL_ITEMS: readonly LearningItem[] = [...itemMap.values()];
export const KANA_ITEMS: readonly KanaItem[] = ALL_ITEMS.filter((i): i is KanaItem => i.kind === 'kana');
export const WORD_ITEMS: readonly WordItem[] = ALL_ITEMS.filter((i): i is WordItem => i.kind === 'word');
export const KANJI_ITEMS: readonly KanjiItem[] = ALL_ITEMS.filter((i): i is KanjiItem => i.kind === 'kanji');
/** The 46 basic hiragana: drives the hiragana mastery seal and achievements. */
export const BASIC_KANA_IDS: ReadonlySet<string> = new Set(
  KANA_ITEMS.filter((k) => k.group === 'basic' && k.moduleId === 'hiragana').map((k) => k.id),
);
export const BASIC_KATAKANA_IDS: ReadonlySet<string> = new Set(
  KANA_ITEMS.filter((k) => k.group === 'basic' && k.moduleId === 'katakana').map((k) => k.id),
);

// Link each kanji to the words written with it (simplest, most common words first).
for (const k of KANJI_ITEMS) {
  const words = WORD_ITEMS.filter((w) => w.written?.includes(k.kana) && w.category !== 'sentence')
    .sort((a, b) => (a.written!.length - b.written!.length) || (Number(a.id.startsWith('nm-')) - Number(b.id.startsWith('nm-'))))
    .slice(0, 8)
    .map((w) => w.id);
  (k as { wordIds: readonly string[] }).wordIds = words;
}

/** Chapters of one learning track, in order. */
export function chaptersOf(moduleId: ModuleId): Chapter[] {
  return CHAPTERS.filter((c) => c.moduleId === moduleId);
}

export function getItem(id: string): LearningItem | undefined {
  return itemMap.get(id);
}

export function requireItem(id: string): LearningItem {
  const item = itemMap.get(id);
  if (!item) throw new Error(`Unknown curriculum item: ${id}`);
  return item;
}

export function getLesson(id: string): Lesson | undefined {
  return lessonMap.get(id);
}

export function getChapter(id: string): Chapter | undefined {
  return chapterMap.get(id);
}

export function getModuleForLesson(lessonId: string): CurriculumModule | undefined {
  return lessonModule.get(lessonId);
}

export function getModule(id: string): CurriculumModule | undefined {
  return MODULES.find((m) => m.id === id);
}

export function lessonItems(lesson: Lesson): LearningItem[] {
  return lesson.itemIds.map(requireItem);
}

/** Lesson in which an item is first taught (not review lessons). */
const firstLessonForItem = new Map<string, Lesson>();
for (const lesson of LESSONS_IN_ORDER) {
  if (lesson.type === 'review') continue;
  for (const id of lesson.itemIds) if (!firstLessonForItem.has(id)) firstLessonForItem.set(id, lesson);
}

export function lessonTeachingItem(itemId: string): Lesson | undefined {
  return firstLessonForItem.get(itemId);
}

/** Index of a lesson in course order, or -1. */
export function lessonOrderIndex(lessonId: string): number {
  return LESSONS_IN_ORDER.findIndex((l) => l.id === lessonId);
}

/** Looks up a kana item by its character, e.g. "か". */
const kanaByChar = new Map(KANA_ITEMS.map((k) => [k.kana, k]));
const kanjiByChar = new Map(KANJI_ITEMS.map((k) => [k.kana, k]));
export function getKanjiByChar(ch: string): KanjiItem | undefined {
  return kanjiByChar.get(ch);
}
export function getKanaByChar(ch: string): KanaItem | undefined {
  return kanaByChar.get(ch);
}

/** Splits a word into taught units, keeping combinations whole: びょういん → びょ, う, い, ん. */
export function kanaUnits(kana: string): string[] {
  return kana.replace(/[\s。、「」？！]/g, '').match(/.[ゃゅょャュョァィゥェォ]?/gu) ?? [];
}

/**
 * Words that become readable with a kana lesson: every word whose kana are all
 * known after the lesson but were not all known before it. This is the "Nature
 * Method" page: new letters on one side, words you can now read on the other.
 */
export function newlyReadableWords(lesson: Lesson): WordItem[] {
  const mod = getModuleForLesson(lesson.id);
  if (mod?.id !== 'hiragana') return [];
  const kanaLessons = LESSONS_IN_ORDER.filter((l) => l.type === 'kana' && getModuleForLesson(l.id)?.id === 'hiragana');
  const idx = kanaLessons.findIndex((l) => l.id === lesson.id);
  if (idx < 0) return [];
  const charsThrough = (end: number) => {
    const chars = new Set<string>();
    for (const l of kanaLessons.slice(0, end)) {
      for (const id of l.itemIds) {
        const it = itemMap.get(id);
        if (it?.kind === 'kana') chars.add(it.kana);
      }
    }
    return chars;
  };
  const before = charsThrough(idx);
  const after = charsThrough(idx + 1);
  const readable = (w: WordItem, chars: Set<string>) => kanaUnits(w.kana).every((unit) => chars.has(unit));
  return WORD_ITEMS.filter(
    (w) => !w.id.startsWith('punct-') && w.category !== 'sentence' && w.category !== 'rule-practice' && readable(w, after) && !readable(w, before),
  ).sort((a, b) => Number(b.loanword ?? false) - Number(a.loanword ?? false));
}
