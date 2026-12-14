import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { getActiveProfileId } from '../database/init';
import { gameRepository, settingsRepository, activityRepository } from '../database/repositories/gameRepository';
import { progressRepository } from '../database/repositories/progressRepository';
import { loadLearnerStats, type LearnerStats } from '../services/statsService';
import { levelFromXp, type LevelInfo } from '../game/xp/levels';
import { DEFAULT_SETTINGS, type Settings } from '../types/settings';
import type {
  AchievementRecord,
  ActivityRecord,
  CharacterProgressRecord,
  CollectionRecord,
  CompanionRecord,
  GameStateRecord,
  InventoryRecord,
  LessonProgressRecord,
  MissionRecord,
  ReviewItemRecord,
} from '../types/db';
import { toLocalDateKey } from '../utils/date';

/**
 * Live views over IndexedDB. useLiveQuery re-runs a query whenever the tables
 * it read are changed (by any component or tab), so the UI always reflects
 * stored data without copying it into global state.
 */

export function useGameState(): GameStateRecord | undefined {
  return useLiveQuery(() => gameRepository.findGameState(getActiveProfileId()), []);
}

export function useLevel(): (LevelInfo & { xp: number }) | undefined {
  const state = useGameState();
  return useMemo(() => (state ? { ...levelFromXp(state.xp), xp: state.xp } : undefined), [state]);
}

export function useSettings(): Settings {
  return useLiveQuery(() => settingsRepository.get(getActiveProfileId()), []) ?? DEFAULT_SETTINGS;
}

export function useSettingsLoaded(): Settings | undefined {
  return useLiveQuery(() => settingsRepository.get(getActiveProfileId()), []);
}

export function useLearnerStats(): LearnerStats | undefined {
  return useLiveQuery(() => loadLearnerStats(getActiveProfileId()), []);
}

export function useCompletedLessons(): Set<string> | undefined {
  return useLiveQuery(() => progressRepository.completedLessonIds(getActiveProfileId()), []);
}

export function useLessonProgress(): LessonProgressRecord[] | undefined {
  return useLiveQuery(() => progressRepository.allLessonProgress(getActiveProfileId()), []);
}

export function useCharacterProgressMap(): Map<string, CharacterProgressRecord> | undefined {
  const rows = useLiveQuery(() => progressRepository.allCharacterProgress(getActiveProfileId()), []);
  return useMemo(() => (rows ? new Map(rows.map((r) => [r.itemId, r])) : undefined), [rows]);
}

export function useReviewItems(): ReviewItemRecord[] | undefined {
  return useLiveQuery(() => progressRepository.allReviewItems(getActiveProfileId()), []);
}

export function useAchievements(): AchievementRecord[] | undefined {
  return useLiveQuery(() => gameRepository.achievements(getActiveProfileId()), []);
}

export function useCompanions(): CompanionRecord[] | undefined {
  return useLiveQuery(() => gameRepository.companions(getActiveProfileId()), []);
}

export function useInventory(): InventoryRecord[] | undefined {
  return useLiveQuery(() => gameRepository.inventory(getActiveProfileId()), []);
}

export function useCollections(): CollectionRecord[] | undefined {
  return useLiveQuery(() => gameRepository.collections(getActiveProfileId()), []);
}

export function useOwnedItemIds(): Set<string> | undefined {
  return useLiveQuery(() => gameRepository.ownedItemIds(getActiveProfileId()), []);
}

export function useTodayMissions(): MissionRecord[] | undefined {
  const today = toLocalDateKey();
  return useLiveQuery(() => gameRepository.missionsForDate(getActiveProfileId(), today), [today]);
}

export function useAllMissions(): MissionRecord[] | undefined {
  return useLiveQuery(() => gameRepository.allMissions(getActiveProfileId()), []);
}

export function useActivity(): ActivityRecord[] | undefined {
  return useLiveQuery(() => activityRepository.all(getActiveProfileId()), []);
}

export function useRecentActivity(limit = 6): ActivityRecord[] | undefined {
  return useLiveQuery(() => activityRepository.recent(getActiveProfileId(), limit), [limit]);
}

/** The active companion with its stored customisation. */
export function useActiveCompanion(): CompanionRecord | undefined {
  const state = useGameState();
  const companions = useCompanions();
  return useMemo(
    () => companions?.find((c) => c.companionId === state?.activeCompanionId),
    [companions, state?.activeCompanionId],
  );
}
