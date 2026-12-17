import { db } from '../../database/db';
import type { LearningEvent, MissionMetric } from '../../types/game';
import type { MissionRecord } from '../../types/db';
import { MISSIONS, selectDailyMissions, type MissionContext } from './definitions';
import { grantReward, type GameTx } from '../rewards/rewardService';
import { rewardKeys } from '../rewards/rules';
import { loadLearnerStats } from '../../services/statsService';
import { computeLessonStates } from '../../services/progression';
import { LESSONS_IN_ORDER } from '../../curriculum/registry';

export async function missionContext(profileId: string, now: number): Promise<MissionContext> {
  const stats = await loadLearnerStats(profileId, now);
  const states = computeLessonStates(stats.completedLessonIds);
  const open = LESSONS_IN_ORDER.filter((l) => states.get(l.id) === 'available' && l.type !== 'review');
  const learnableNow = open.flatMap((l) => l.itemIds).filter((id) => !stats.learnedItemIds.has(id)).length;
  const writing = await db.characterProgress.where('profileId').equals(profileId).toArray();
  return {
    kanaLearned: stats.kanaLearned,
    learnableNow,
    hasOpenLesson: open.length > 0,
    reviewsDue: stats.reviewsDue,
    readableWords: stats.readableWordIds.length,
    writingSessions: writing.reduce((s, p) => s + p.traceSessions + p.freehandSessions, 0),
  };
}

/** Creates today's missions if they don't exist yet. Idempotent per date. */
export async function ensureDailyMissions(profileId: string, date: string, now: number = Date.now()): Promise<MissionRecord[]> {
  return db.transaction('rw', [db.missionProgress, db.characterProgress, db.reviewItems, db.lessonProgress, db.quizAttempts], async () => {
    const existing = await db.missionProgress.where('[profileId+date]').equals([profileId, date]).toArray();
    if (existing.length > 0) return existing;
    const ctx = await missionContext(profileId, now);
    const records: MissionRecord[] = selectDailyMissions(date, profileId, ctx).map((m) => ({
      id: `${profileId}:${date}:${m.id}`,
      profileId,
      date,
      missionId: m.id,
      metric: m.metric,
      target: m.target,
      progress: 0,
    }));
    await db.missionProgress.bulkAdd(records);
    return records;
  });
}

export function metricIncrements(events: readonly LearningEvent[]): Map<MissionMetric, number> {
  const inc = new Map<MissionMetric, number>();
  const add = (m: MissionMetric, n = 1) => inc.set(m, (inc.get(m) ?? 0) + n);
  for (const e of events) {
    switch (e.type) {
      case 'item_learned':
        add('items_learned');
        break;
      case 'lesson_completed':
        add('lessons_completed');
        break;
      case 'question_answered':
        if (!e.correct) break;
        add('questions_correct');
        if (e.romajiFree) add('romaji_free_correct');
        if (e.questionType === 'reading' || e.questionType === 'word-to-meaning') add('reading_correct');
        break;
      case 'revision_completed':
        add('revision_sessions');
        break;
      case 'writing_completed':
        add(e.mode === 'trace' ? 'trace_sessions' : 'freehand_sessions');
        break;
      case 'challenge_completed':
        add('challenges');
        break;
      case 'flashcards_completed':
        add('revision_sessions');
        add('questions_correct', e.known);
        break;
      case 'exercise_completed':
        add('challenges');
        break;
      default:
        break;
    }
  }
  return inc;
}

export async function trackMissions(tx: GameTx, events: readonly LearningEvent[]): Promise<void> {
  const inc = metricIncrements(events);
  if (inc.size === 0) return;
  const missions = await db.missionProgress.where('[profileId+date]').equals([tx.profileId, tx.date]).toArray();
  for (const mission of missions) {
    if (mission.completedAt) continue;
    const add = inc.get(mission.metric);
    if (!add) continue;
    mission.progress = Math.min(mission.target, mission.progress + add);
    if (mission.progress >= mission.target) {
      mission.completedAt = tx.now;
      const def = MISSIONS.find((m) => m.id === mission.missionId);
      const granted = await grantReward(tx, {
        key: rewardKeys.mission(mission.date, mission.missionId),
        reason: `Mission: ${def?.title ?? mission.missionId}`,
        xp: def?.reward.xp ?? 0,
        coins: def?.reward.coins ?? 0,
      });
      if (granted) tx.summary.missionIds.push(mission.missionId);
    }
    await db.missionProgress.put(mission);
  }
}
