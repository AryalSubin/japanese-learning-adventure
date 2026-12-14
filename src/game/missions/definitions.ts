import type { MissionDefinition } from '../../types/game';
import { seededRng, shuffle } from '../../utils/random';

export const MISSIONS: readonly MissionDefinition[] = [
  // Beginner: learning new material
  { id: 'learn-3', tier: 'beginner', metric: 'items_learned', target: 3, title: 'Learn 3 new characters', description: 'Pass a lesson to learn its characters.', reward: { xp: 25, coins: 15 } },
  { id: 'learn-5', tier: 'beginner', metric: 'items_learned', target: 5, title: 'Learn 5 new characters', description: 'Pass a lesson to learn its characters.', reward: { xp: 35, coins: 20 } },
  { id: 'lesson-1', tier: 'beginner', metric: 'lessons_completed', target: 1, title: 'Complete a lesson', description: 'Any lesson counts, even one you are revisiting.', reward: { xp: 30, coins: 20 } },
  { id: 'correct-10', tier: 'beginner', metric: 'questions_correct', target: 10, title: 'Answer 10 questions correctly', description: 'Lessons, practice and revision all count.', reward: { xp: 20, coins: 10 } },
  // Intermediate: practice and recall
  { id: 'correct-25', tier: 'intermediate', metric: 'questions_correct', target: 25, title: 'Answer 25 questions correctly', description: 'Lessons, practice and revision all count.', reward: { xp: 35, coins: 20 } },
  { id: 'romaji-free-8', tier: 'intermediate', metric: 'romaji_free_correct', target: 8, title: 'Romaji-free: 8 correct answers', description: 'Answer without showing a romaji hint.', reward: { xp: 35, coins: 20 } },
  { id: 'revision-1', tier: 'intermediate', metric: 'revision_sessions', target: 1, title: 'Finish a revision session', description: 'Review the characters that are due today.', reward: { xp: 30, coins: 15 } },
  { id: 'read-6', tier: 'intermediate', metric: 'reading_correct', target: 6, title: 'Read 6 Japanese words', description: 'Vocabulary and reading questions count.', reward: { xp: 35, coins: 20 } },
  { id: 'challenge-1', tier: 'intermediate', metric: 'challenges', target: 1, title: 'Try a timed challenge', description: 'Speed round or perfect streak.', reward: { xp: 25, coins: 15 } },
  // Writing
  { id: 'trace-3', tier: 'writing', metric: 'trace_sessions', target: 3, title: 'Trace 3 characters', description: 'Use guided tracing in Writing practice.', reward: { xp: 25, coins: 15 } },
  { id: 'freehand-2', tier: 'writing', metric: 'freehand_sessions', target: 2, title: 'Write 2 characters freehand', description: 'Write without the guide, then check your work.', reward: { xp: 30, coins: 20 } },
];

export interface MissionContext {
  kanaLearned: number;
  /** Characters still to learn in lessons that are currently open. */
  learnableNow: number;
  hasOpenLesson: boolean;
  reviewsDue: number;
  readableWords: number;
  writingSessions: number;
}

function eligible(m: MissionDefinition, c: MissionContext): boolean {
  switch (m.metric) {
    case 'items_learned':
      return c.hasOpenLesson && c.learnableNow >= m.target;
    case 'lessons_completed':
      return true;
    case 'questions_correct':
      return m.target <= 10 || c.kanaLearned >= 15;
    case 'romaji_free_correct':
      return c.kanaLearned >= 15;
    case 'revision_sessions':
      return c.reviewsDue > 0 || c.kanaLearned >= 10;
    case 'reading_correct':
      return c.readableWords >= 4;
    case 'challenges':
      return c.kanaLearned >= 10;
    case 'trace_sessions':
      return true;
    case 'freehand_sessions':
      return c.writingSessions >= 3;
  }
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Picks three daily missions suited to the learner: one about new learning
 * (or revision once everything open is learned), one about practice, one
 * about writing or review. Deterministic for a given date and profile, so the
 * set doesn't change on reload.
 */
export function selectDailyMissions(date: string, profileId: string, ctx: MissionContext): MissionDefinition[] {
  const rng = seededRng(hash(`${profileId}:${date}`));
  const pool = MISSIONS.filter((m) => eligible(m, ctx));
  const pick = (filter: (m: MissionDefinition) => boolean, taken: MissionDefinition[]) =>
    shuffle(pool.filter((m) => filter(m) && !taken.some((t) => t.metric === m.metric)), rng)[0];

  const chosen: MissionDefinition[] = [];
  const learning = pick((m) => m.metric === 'items_learned' || m.metric === 'lessons_completed', chosen)
    ?? pick((m) => m.metric === 'revision_sessions', chosen);
  if (learning) chosen.push(learning);
  const practice = pick((m) => m.tier === 'intermediate' || m.metric === 'questions_correct', chosen);
  if (practice) chosen.push(practice);
  const third = pick((m) => m.tier === 'writing' || m.metric === 'revision_sessions', chosen)
    ?? pick(() => true, chosen);
  if (third) chosen.push(third);
  return chosen;
}
