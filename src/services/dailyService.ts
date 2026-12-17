import { db } from '../database/db';
import { getActiveProfileId } from '../database/init';
import type { ActivityRecord, ActivityType, DailySessionRecord, DailyStepState } from '../types/db';
import type { LearningEvent, PetChallengeKind, RewardSummary } from '../types/game';
import { CONVERSATIONS } from '../curriculum/conversations/data';
import { recommendedLessonIn } from './progression';
import { getLesson } from '../curriculum/registry';
import { runGameTransaction } from './gameTransaction';
import { grantReward } from '../game/rewards/rewardService';
import { toLocalDateKey } from '../utils/date';

/**
 * The daily session: a short, skippable plan (10–20 minutes) that mixes
 * review, something new, script practice, a sentence pattern and a small
 * conversation. The plan is fixed when the session starts; steps tick
 * themselves off when the matching activity is saved.
 */

export interface DailyPlanInput {
  completed: ReadonlySet<string>;
  reviewsDue: number;
  /** Items learned so far (kana, words, kanji). */
  learned: number;
  kanjiLearned: number;
  conversationsCleared: ReadonlySet<string>;
  minutes: number;
  petEnabled: boolean;
  petChallenge?: PetChallengeKind | undefined;
  petName?: string | undefined;
}

export const DAILY_REWARD = { xp: 40, coins: 20 } as const;
export const dailyRewardKey = (date: string) => `daily:${date}`;

/** Practice mode for a pet's mini challenge. */
export function petChallengeMode(kind: PetChallengeKind, kanjiLearned: number): string {
  switch (kind) {
    case 'meaning':
      return 'vocabulary';
    case 'reading':
      return 'reading';
    case 'speed':
      return 'speed';
    case 'spot-trick':
      return 'mixed';
    case 'kanji-hint':
      return kanjiLearned >= 3 ? 'kanji' : 'mixed';
  }
}

export function planDaily(p: DailyPlanInput): DailyStepState[] {
  const steps: DailyStepState[] = [];
  const reviewSize = p.minutes >= 20 ? 20 : p.minutes >= 15 ? 15 : 10;

  if (p.reviewsDue > 0) {
    steps.push({ kind: 'review', status: 'todo', to: '/flashcards?due=1', title: `Review ${Math.min(p.reviewsDue, reviewSize)} due cards`, detail: 'Spaced review of what you’ve learned, due cards first.', minutes: 3 });
  } else if (p.learned >= 5) {
    steps.push({ kind: 'review', status: 'todo', to: '/practice/revision', title: 'Quick revision', detail: 'Nothing is due, so a short mixed warm-up.', minutes: 3 });
  }

  const newLesson = recommendedLessonIn('hiragana', p.completed) ?? recommendedLessonIn('vocabulary', p.completed);
  if (newLesson) steps.push({ kind: 'new', status: 'todo', target: newLesson.id, to: `/learn/${newLesson.id}`, title: newLesson.title, detail: 'Your next lesson.', minutes: 5 });

  const scriptLesson = recommendedLessonIn('katakana', p.completed) ?? recommendedLessonIn('kanji', p.completed);
  if (p.minutes >= 15 || !newLesson) {
    if (scriptLesson && scriptLesson.id !== newLesson?.id)
      steps.push({ kind: 'script', status: 'todo', target: scriptLesson.id, to: `/learn/${scriptLesson.id}`, title: scriptLesson.title, detail: scriptLesson.moduleId === 'kanji' ? 'A few new kanji.' : 'Katakana practice.', minutes: 4 });
    else if (p.learned >= 5) steps.push({ kind: 'script', status: 'todo', target: 'writing', to: '/writing', title: 'Write a few characters', detail: 'Trace or write from memory.', minutes: 3 });
  }

  const grammar = recommendedLessonIn('grammar', p.completed);
  if (grammar) steps.push({ kind: 'sentence', status: 'todo', target: grammar.id, to: `/learn/${grammar.id}`, title: grammar.title, detail: 'A sentence pattern with practice.', minutes: 4 });
  else if (p.learned >= 10) steps.push({ kind: 'sentence', status: 'todo', target: 'reading', to: '/practice/reading', title: 'Read words in context', detail: 'Reading practice with the words you know.', minutes: 3 });

  const convo = CONVERSATIONS.find((c) => !p.conversationsCleared.has(c.id)) ?? CONVERSATIONS[0];
  if (convo && p.learned >= 5)
    steps.push({ kind: 'conversation', status: 'todo', target: convo.id, to: `/read/${convo.id}`, title: convo.title, detail: `A short conversation: ${convo.scenario.toLowerCase()}.`, minutes: 4, optional: p.minutes < 15 });

  if (p.petEnabled && p.petChallenge && p.learned >= 5) {
    const mode = petChallengeMode(p.petChallenge, p.kanjiLearned);
    steps.push({ kind: 'pet', status: 'todo', target: mode, to: `/practice/${mode}`, title: `${p.petName ?? 'Your pet'}’s challenge`, detail: 'A quick bonus round. Optional.', minutes: 2, optional: true });
  }

  // A brand-new learner: just the first lesson.
  return steps;
}

const STEP_ACTIVITY: Record<DailyStepState['kind'], ActivityType[]> = {
  review: ['revision', 'flashcards'],
  new: ['lesson'],
  script: ['writing'],
  sentence: ['quiz', 'grammar'],
  conversation: ['reading'],
  pet: ['quiz', 'challenge'],
};

/**
 * Marks steps done from what happened since the session started. A lesson
 * step is done when its lesson is completed (it was open, not completed, when
 * the plan was made); other steps when a matching activity was saved. Each
 * activity ticks off at most one step.
 */
export function resolveSteps(session: DailySessionRecord, activity: readonly ActivityRecord[], completed: ReadonlySet<string>): DailyStepState[] {
  const unused = activity.filter((a) => a.at >= session.startedAt);
  return session.steps.map((step) => {
    if (step.status !== 'todo') return step;
    if (step.target && getLesson(step.target)) return completed.has(step.target) ? { ...step, status: 'done' } : step;
    const i = unused.findIndex((a) => STEP_ACTIVITY[step.kind].includes(a.type));
    if (i < 0) return step;
    unused.splice(i, 1);
    return { ...step, status: 'done' };
  });
}

/** Finished when every required step is done or skipped and at least one step was actually done. */
export function isDailyComplete(steps: readonly DailyStepState[]): boolean {
  if (!steps.some((s) => s.status === 'done')) return false;
  return steps.every((s) => s.status !== 'todo' || s.optional);
}

export const dailyId = (profileId: string, date: string) => `${profileId}:${date}`;

export async function startDailySession(steps: DailyStepState[], now = Date.now()): Promise<DailySessionRecord> {
  const profileId = getActiveProfileId();
  const date = toLocalDateKey(now);
  const id = dailyId(profileId, date);
  return db.transaction('rw', db.dailySessions, async () => {
    const existing = await db.dailySessions.get(id);
    if (existing) return existing;
    const record: DailySessionRecord = { id, profileId, date, startedAt: now, steps };
    await db.dailySessions.put(record);
    return record;
  });
}

export async function updateDailySteps(id: string, steps: DailyStepState[]): Promise<void> {
  await db.dailySessions.update(id, { steps });
}

export async function skipDailyStep(id: string, index: number): Promise<void> {
  await db.transaction('rw', db.dailySessions, async () => {
    const s = await db.dailySessions.get(id);
    if (!s || !s.steps[index] || s.steps[index]!.status !== 'todo') return;
    s.steps[index] = { ...s.steps[index]!, status: 'skipped' };
    await db.dailySessions.put(s);
  });
}

/** Completes today's session once (idempotent): reward, streak, missions, achievements. */
export async function completeDailySession(id: string, now = Date.now()): Promise<RewardSummary | null> {
  const { result, summary } = await runGameTransaction(async (tx) => {
    const s = await db.dailySessions.get(id);
    if (!s || s.completedAt || !isDailyComplete(s.steps)) return { result: false, events: [] as LearningEvent[] };
    s.completedAt = now;
    await db.dailySessions.put(s);
    await grantReward(tx, { key: dailyRewardKey(s.date), reason: 'Daily session complete', ...DAILY_REWARD });
    await db.activityLog.add({ profileId: tx.profileId, date: tx.date, at: now, type: 'daily', activeMs: 0, count: s.steps.filter((x) => x.status === 'done').length, label: 'Daily session complete' });
    return { result: true, events: [{ type: 'daily_completed', date: s.date }] as LearningEvent[] };
  }, { now });
  return result ? summary : null;
}
