import type { Chapter, Lesson } from '../types/curriculum';
import { CHAPTERS, LESSONS_IN_ORDER, getLesson } from '../curriculum/registry';

/**
 * Course progression rules (pure):
 * - Chapter 1 is open from the start; each later chapter opens when every
 *   lesson of the previous chapter is completed.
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
  let previousComplete = true;
  for (const chapter of CHAPTERS) {
    const complete = isChapterComplete(chapter, completed);
    states.set(chapter.id, complete ? 'completed' : previousComplete ? 'available' : 'locked');
    previousComplete = complete;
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

/** Chapter the learner is currently in (first not fully completed, or the last). */
export function currentChapter(completed: ReadonlySet<string>): Chapter {
  return CHAPTERS.find((c) => !isChapterComplete(c, completed)) ?? CHAPTERS[CHAPTERS.length - 1]!;
}
