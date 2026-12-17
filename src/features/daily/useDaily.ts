import { useEffect, useMemo, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../database/db';
import { getActiveProfileId } from '../../database/init';
import { useActiveCompanion, useCompletedLessons, useLearnerStats, useSettings } from '../../hooks/useLiveData';
import { useSkillProgress } from '../../hooks/useReading';
import { useUiStore } from '../../stores/uiStore';
import { getCompanion } from '../../game/companions/definitions';
import { completeDailySession, dailyId, isDailyComplete, planDaily, resolveSteps, updateDailySteps } from '../../services/dailyService';
import { toLocalDateKey } from '../../utils/date';
import type { DailySessionRecord, DailyStepState } from '../../types/db';

export interface DailyState {
  loaded: boolean;
  /** Today's saved session, if started. */
  session: DailySessionRecord | undefined;
  /** The plan that would start now (or today's saved steps). */
  steps: DailyStepState[];
  complete: boolean;
}

/**
 * Today's daily session: the plan before it starts, then the saved steps,
 * ticked off automatically as matching activity is saved. Completion is
 * granted once, from whichever page notices it first.
 */
export function useDaily(): DailyState {
  const stats = useLearnerStats();
  const completed = useCompletedLessons();
  const settings = useSettings();
  const convos = useSkillProgress('conversation');
  const companion = useActiveCompanion();
  const celebrate = useUiStore((s) => s.celebrate);
  const date = toLocalDateKey();
  const id = dailyId(getActiveProfileId(), date);
  const session = useLiveQuery(() => db.dailySessions.get(id), [id], null);
  const activity = useLiveQuery(
    async () => {
      if (!session) return [];
      return db.activityLog.where('[profileId+at]').between([getActiveProfileId(), session.startedAt], [getActiveProfileId(), Infinity]).toArray();
    },
    [session?.startedAt],
    undefined,
  );

  const plan = useMemo(() => {
    if (!stats || !completed || !convos) return [];
    const def = companion ? getCompanion(companion.companionId) : undefined;
    return planDaily({
      completed,
      reviewsDue: stats.reviewsDue,
      learned: stats.kanaLearned + stats.katakanaLearned + stats.wordsLearned + stats.kanjiLearned,
      kanjiLearned: stats.kanjiLearned,
      conversationsCleared: new Set(convos.filter((c) => c.completedAt).map((c) => c.skillId)),
      minutes: settings.dailyMinutes,
      petEnabled: settings.petEnabled,
      petChallenge: def?.challenge,
      petName: companion?.nickname ?? def?.name,
    });
  }, [stats, completed, convos, settings.dailyMinutes, settings.petEnabled, companion]);

  // Tick off steps from saved activity.
  const resolved = useMemo(() => (session && activity && completed ? resolveSteps(session, activity, completed) : session?.steps), [session, activity, completed]);
  useEffect(() => {
    if (!session || !resolved) return;
    const changed = resolved.some((s, i) => s.status !== session.steps[i]?.status);
    if (changed) void updateDailySteps(session.id, resolved);
  }, [session, resolved]);

  // Grant completion once.
  const completing = useRef(false);
  useEffect(() => {
    if (!session || session.completedAt || completing.current || !isDailyComplete(session.steps)) return;
    completing.current = true;
    void completeDailySession(session.id)
      .then((summary) => summary && celebrate(summary))
      .finally(() => {
        completing.current = false;
      });
  }, [session, celebrate]);

  const loaded = session !== null && !!stats && !!completed && !!convos;
  const steps = session ? (resolved ?? session.steps) : plan;
  return { loaded, session: session ?? undefined, steps, complete: !!session?.completedAt };
}
