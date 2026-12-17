import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { getActiveProfileId } from '../database/init';
import { db } from '../database/db';
import { useLearnerStats, useSettings } from './useLiveData';
import { computeStage, resolveAssistance, type Assistance, type Stage } from '../services/stageService';
import { getLesson } from '../curriculum/registry';
import type { ScriptKnowledge } from '../services/quizEngine';
import type { SkillProgressRecord } from '../types/db';

const EMPTY: ScriptKnowledge = { chars: new Set(), kanji: new Set() };

export function useSkillProgress(kind?: SkillProgressRecord['kind']): SkillProgressRecord[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.skillProgress.where('profileId').equals(getActiveProfileId()).toArray();
    return kind ? all.filter((r) => r.kind === kind) : all;
  }, [kind]);
}

/** What the learner can read right now. */
export function useScriptKnowledge(): ScriptKnowledge {
  const stats = useLearnerStats();
  return stats?.knowledge ?? EMPTY;
}

export interface ReadingContext {
  stage: Stage;
  assist: Assistance;
  knowledge: ScriptKnowledge;
  loaded: boolean;
}

/** Stage, display assistance (settings applied) and known characters, in one place. */
export function useReading(): ReadingContext {
  const stats = useLearnerStats();
  const settings = useSettings();
  const skills = useSkillProgress();
  return useMemo(() => {
    const grammarDone = stats ? [...stats.completedLessonIds].filter((id) => getLesson(id)?.type === 'grammar').length : 0;
    const conversationsDone = skills?.filter((s) => s.kind === 'conversation' && s.completedAt).length ?? 0;
    const stage = computeStage({
      basicHiragana: stats?.basicKanaLearned ?? 0,
      basicKatakana: stats?.basicKatakanaLearned ?? 0,
      kanjiLearned: stats?.kanjiLearned ?? 0,
      grammarDone: grammarDone + (skills?.filter((s) => s.kind === 'grammar' && s.completedAt).length ?? 0),
      conversationsDone,
      accuracy: stats?.recentAccuracy ?? null,
    });
    return { stage, assist: resolveAssistance(stage, settings), knowledge: stats?.knowledge ?? EMPTY, loaded: !!stats && !!skills };
  }, [stats, settings, skills]);
}
