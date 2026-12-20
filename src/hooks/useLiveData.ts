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

/**
 * The last result of each live query, kept across mounts. A page that opens
 * again starts from what it showed last time (then updates live) instead of
 * flashing a loader while IndexedDB answers.
 */
const liveCache = new Map<string, unknown>();

export function useCachedLiveQuery<T>(name: string, querier: () => Promise<T> | T, deps: readonly unknown[] = []): T | undefined {
  const key = `${getActiveProfileId()}|${name}|${deps.map(String).join(',')}`;
  const value = useLiveQuery(querier, [...deps], liveCache.get(key) as T | undefined);
  if (value !== undefined) liveCache.set(key, value);
  return value;
}

export function useGameState(): GameStateRecord | undefined {
  return useCachedLiveQuery('useGameState', () => gameRepository.findGameState(getActiveProfileId()), []);
}

export function useLevel(): (LevelInfo & { xp: number }) | undefined {
  const state = useGameState();
  return useMemo(() => (state ? { ...levelFromXp(state.xp), xp: state.xp } : undefined), [state]);
}

export function useSettings(): Settings {
  return useCachedLiveQuery('useSettings', () => settingsRepository.get(getActiveProfileId()), []) ?? DEFAULT_SETTINGS;
}

export function useSettingsLoaded(): Settings | undefined {
  return useCachedLiveQuery('useSettingsLoaded', () => settingsRepository.get(getActiveProfileId()), []);
}

export function useLearnerStats(): LearnerStats | undefined {
  return useCachedLiveQuery('useLearnerStats', () => loadLearnerStats(getActiveProfileId()), []);
}

export function useCompletedLessons(): Set<string> | undefined {
  return useCachedLiveQuery('useCompletedLessons', () => progressRepository.completedLessonIds(getActiveProfileId()), []);
}

export function useLessonProgress(): LessonProgressRecord[] | undefined {
  return useCachedLiveQuery('useLessonProgress', () => progressRepository.allLessonProgress(getActiveProfileId()), []);
}

export function useCharacterProgressMap(): Map<string, CharacterProgressRecord> | undefined {
  const rows = useCachedLiveQuery('useCharacterProgressMap', () => progressRepository.allCharacterProgress(getActiveProfileId()), []);
  return useMemo(() => (rows ? new Map(rows.map((r) => [r.itemId, r])) : undefined), [rows]);
}

export function useReviewItems(): ReviewItemRecord[] | undefined {
  return useCachedLiveQuery('useReviewItems', () => progressRepository.allReviewItems(getActiveProfileId()), []);
}

export function useAchievements(): AchievementRecord[] | undefined {
  return useCachedLiveQuery('useAchievements', () => gameRepository.achievements(getActiveProfileId()), []);
}

export function useCompanions(): CompanionRecord[] | undefined {
  return useCachedLiveQuery('useCompanions', () => gameRepository.companions(getActiveProfileId()), []);
}

export function useInventory(): InventoryRecord[] | undefined {
  return useCachedLiveQuery('useInventory', () => gameRepository.inventory(getActiveProfileId()), []);
}

export function useCollections(): CollectionRecord[] | undefined {
  return useCachedLiveQuery('useCollections', () => gameRepository.collections(getActiveProfileId()), []);
}

export function useOwnedItemIds(): Set<string> | undefined {
  return useCachedLiveQuery('useOwnedItemIds', () => gameRepository.ownedItemIds(getActiveProfileId()), []);
}

export function useTodayMissions(): MissionRecord[] | undefined {
  const today = toLocalDateKey();
  return useCachedLiveQuery('useTodayMissions', () => gameRepository.missionsForDate(getActiveProfileId(), today), [today]);
}

export function useAllMissions(): MissionRecord[] | undefined {
  return useCachedLiveQuery('useAllMissions', () => gameRepository.allMissions(getActiveProfileId()), []);
}

export function useActivity(): ActivityRecord[] | undefined {
  return useCachedLiveQuery('useActivity', () => activityRepository.all(getActiveProfileId()), []);
}

export function useRecentActivity(limit = 6): ActivityRecord[] | undefined {
  return useCachedLiveQuery('useRecentActivity', () => activityRepository.recent(getActiveProfileId(), limit), [limit]);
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
