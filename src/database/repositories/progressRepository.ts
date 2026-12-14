import { db } from '../db';
import type {
  CharacterProgressRecord,
  LessonProgressRecord,
  QuizAttemptRecord,
  ReviewItemRecord,
} from '../../types/db';
import type { ModuleId } from '../../types/curriculum';

/** Typed access to learning-progress tables. All functions are profile-scoped. */

export const progressId = (profileId: string, itemId: string) => `${profileId}:${itemId}`;

export function emptyProgress(profileId: string, itemId: string, moduleId: ModuleId): CharacterProgressRecord {
  return {
    id: progressId(profileId, itemId),
    profileId,
    itemId,
    moduleId,
    correct: 0,
    incorrect: 0,
    streak: 0,
    lapses: 0,
    traceSessions: 0,
    freehandSessions: 0,
    writingBest: 0,
  };
}

export const progressRepository = {
  allCharacterProgress(profileId: string): Promise<CharacterProgressRecord[]> {
    return db.characterProgress.where('profileId').equals(profileId).toArray();
  },
  getCharacterProgress(profileId: string, itemId: string): Promise<CharacterProgressRecord | undefined> {
    return db.characterProgress.get(progressId(profileId, itemId));
  },
  putCharacterProgress(record: CharacterProgressRecord): Promise<string> {
    return db.characterProgress.put(record);
  },

  allReviewItems(profileId: string): Promise<ReviewItemRecord[]> {
    return db.reviewItems.where('profileId').equals(profileId).toArray();
  },
  getReviewItem(profileId: string, itemId: string): Promise<ReviewItemRecord | undefined> {
    return db.reviewItems.get(progressId(profileId, itemId));
  },
  putReviewItem(record: ReviewItemRecord): Promise<string> {
    return db.reviewItems.put(record);
  },
  /** Review items due at or before `now`, using the compound index. */
  dueReviewItems(profileId: string, now: number): Promise<ReviewItemRecord[]> {
    return db.reviewItems
      .where('[profileId+dueAt]')
      .between([profileId, -Infinity], [profileId, now], true, true)
      .toArray();
  },

  allLessonProgress(profileId: string): Promise<LessonProgressRecord[]> {
    return db.lessonProgress.where('profileId').equals(profileId).toArray();
  },
  async completedLessonIds(profileId: string): Promise<Set<string>> {
    const rows = await db.lessonProgress.where('[profileId+status]').equals([profileId, 'completed']).toArray();
    return new Set(rows.map((r) => r.lessonId));
  },
  getLessonProgress(profileId: string, lessonId: string): Promise<LessonProgressRecord | undefined> {
    return db.lessonProgress.get(progressId(profileId, lessonId));
  },
  putLessonProgress(record: LessonProgressRecord): Promise<string> {
    return db.lessonProgress.put(record);
  },

  addQuizAttempt(record: QuizAttemptRecord): Promise<string> {
    return db.quizAttempts.add(record);
  },
  recentQuizAttempts(profileId: string, limit: number): Promise<QuizAttemptRecord[]> {
    return db.quizAttempts
      .where('[profileId+finishedAt]')
      .between([profileId, -Infinity], [profileId, Infinity])
      .reverse()
      .limit(limit)
      .toArray();
  },
  allQuizAttempts(profileId: string): Promise<QuizAttemptRecord[]> {
    return db.quizAttempts.where('profileId').equals(profileId).toArray();
  },
};
