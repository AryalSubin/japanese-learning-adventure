import { db } from '../database/db';
import { initDatabase } from '../database/init';
import { getLesson, requireItem } from '../curriculum/registry';
import type { AnswerRecord, QuizResult } from '../types/quiz';

/** Fresh database for each test (real Dexie on fake-indexeddb). */
export async function resetTestDatabase(): Promise<void> {
  db.close();
  await db.delete();
  await initDatabase();
}

/** Builds a lesson quiz result answering every lesson item `perItem` times. */
export function lessonResult(lessonId: string, opts: { wrong?: number; perItem?: number; at?: number } = {}): QuizResult {
  const lesson = getLesson(lessonId)!;
  const at = opts.at ?? Date.now();
  const perItem = opts.perItem ?? 2;
  const answers: AnswerRecord[] = [];
  lesson.itemIds.forEach((itemId) => {
    for (let i = 0; i < perItem; i++) {
      answers.push({
        questionId: `${itemId}-${i}`,
        itemId,
        type: requireItem(itemId).kind === 'kana' ? 'kana-to-romaji' : 'reading',
        chosenItemId: itemId,
        correct: true,
        responseMs: 1500,
        usedHint: false,
      });
    }
  });
  for (let i = 0; i < (opts.wrong ?? 0) && i < answers.length; i++) {
    answers[i] = { ...answers[i]!, correct: false, chosenItemId: 'distractor:x' };
  }
  const correct = answers.filter((a) => a.correct).length;
  return {
    kind: 'lesson',
    lessonId,
    startedAt: at - 60_000,
    finishedAt: at,
    answers,
    total: answers.length,
    correct,
    accuracy: correct / answers.length,
    activeMs: answers.length * 1500,
    romajiAssist: 'full',
  };
}
