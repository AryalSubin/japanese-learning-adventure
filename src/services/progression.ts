import type { Chapter, Lesson } from '../types/curriculum';
import { CHAPTERS, LESSONS_IN_ORDER, MODULES, getChapter, getLesson } from '../curriculum/registry';

/**
 * Course progression rules (pure):
 * - Each module (hiragana, vocabulary, katakana, kanji, grammar) is its own
 *   track. A track's first chapter opens when every chapter it lists in
 *   `unlockAfter` is complete (or immediately when it lists none); each later
 *   chapter of the track opens when the previous one is complete.
 * - Inside a chapter, lessons open one after another.
 * - Completed lessons always stay open for revisiting.
 * Coins and cosmetics never affect what can be learned.
 */
export type LessonState = 'locked' | 'available' | 'completed';
export type ChapterState = 'locked' | 'available' | 'completed';

export function isChapterComplete(chapter: Chapter, completed: ReadonlySet<string>): boolean {
  return chapter.lessonIds.every((id) => completed.has(id));
}

export function computeChapterStates(completed: ReadonlySet<string>): Map<string, ChapterState> {
  const states = new Map<string, ChapterState>();
  const done = (id: string) => {
    const c = getChapter(id);
    return c ? isChapterComplete(c, completed) : true;
  };
  for (const mod of MODULES) {
    let previousComplete = (mod.unlockAfter ?? []).every(done);
    const chapters = CHAPTERS.filter((c) => c.moduleId === mod.id);
    for (const chapter of chapters) {
      const complete = isChapterComplete(chapter, completed);
      states.set(chapter.id, complete ? 'completed' : previousComplete ? 'available' : 'locked');
      previousComplete = complete;
    }
  }
  return states;
}

export function computeLessonStates(completed: ReadonlySet<string>): Map<string, LessonState> {
  const chapters = computeChapterStates(completed);
  const states = new Map<string, LessonState>();
  for (const chapter of CHAPTERS) {
    const chapterOpen = chapters.get(chapter.id) !== 'locked';
    let previousDone = true;
    for (const id of chapter.lessonIds) {
      const done = completed.has(id);
      states.set(id, done ? 'completed' : chapterOpen && previousDone ? 'available' : 'locked');
      previousDone = done;
    }
  }
  return states;
}

/** The lesson the learner should do next: the first open, uncompleted lesson. */
export function recommendedLesson(completed: ReadonlySet<string>): Lesson | undefined {
  const states = computeLessonStates(completed);
  return LESSONS_IN_ORDER.find((l) => states.get(l.id) === 'available');
}

export function isLessonUnlocked(lessonId: string, completed: ReadonlySet<string>): boolean {
  if (!getLesson(lessonId)) return false;
  return computeLessonStates(completed).get(lessonId) !== 'locked';
}

/** Chapter the learner is currently in (first open, not fully completed chapter, or the last). */
export function currentChapter(completed: ReadonlySet<string>): Chapter {
  const states = computeChapterStates(completed);
  return CHAPTERS.find((c) => states.get(c.id) === 'available') ?? CHAPTERS[CHAPTERS.length - 1]!;
}

/** Recommended next lesson inside one track. */
export function recommendedLessonIn(moduleId: string, completed: ReadonlySet<string>): Lesson | undefined {
  const states = computeLessonStates(completed);
  const ids = new Set(CHAPTERS.filter((c) => c.moduleId === moduleId).flatMap((c) => c.lessonIds));
  return LESSONS_IN_ORDER.find((l) => ids.has(l.id) && states.get(l.id) === 'available');
}

/** Why a track is locked, as chapter titles to finish first. */
export function trackPrerequisites(moduleId: string, completed: ReadonlySet<string>): Chapter[] {
  const mod = MODULES.find((m) => m.id === moduleId);
  return (mod?.unlockAfter ?? [])
    .map((id) => getChapter(id))
    .filter((c): c is Chapter => !!c && !isChapterComplete(c, completed));
}
