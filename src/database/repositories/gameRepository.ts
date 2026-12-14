import { db } from '../db';
import type {
  AchievementRecord,
  ActivityRecord,
  CollectionRecord,
  CompanionRecord,
  GameStateRecord,
  InventoryRecord,
  MissionRecord,
  RewardLedgerRecord,
  SettingsRecord,
} from '../../types/db';
import { DEFAULT_SETTINGS, type Settings } from '../../types/settings';

/** Typed access to game, settings and activity tables. All functions are profile-scoped. */
export const gameRepository = {
  async getGameState(profileId: string): Promise<GameStateRecord> {
    const state = await db.gameState.get(profileId);
    if (!state) throw new Error(`Game state missing for profile ${profileId}`);
    return state;
  },
  /** Non-throwing read for live views (data can be briefly absent mid-replace). */
  findGameState(profileId: string): Promise<GameStateRecord | undefined> {
    return db.gameState.get(profileId);
  },
  putGameState(state: GameStateRecord): Promise<string> {
    return db.gameState.put(state);
  },

  achievements(profileId: string): Promise<AchievementRecord[]> {
    return db.achievements.where('profileId').equals(profileId).toArray();
  },
  companions(profileId: string): Promise<CompanionRecord[]> {
    return db.companions.where('profileId').equals(profileId).toArray();
  },
  inventory(profileId: string): Promise<InventoryRecord[]> {
    return db.inventory.where('profileId').equals(profileId).toArray();
  },
  collections(profileId: string): Promise<CollectionRecord[]> {
    return db.collections.where('profileId').equals(profileId).toArray();
  },
  missionsForDate(profileId: string, date: string): Promise<MissionRecord[]> {
    return db.missionProgress.where('[profileId+date]').equals([profileId, date]).toArray();
  },
  allMissions(profileId: string): Promise<MissionRecord[]> {
    return db.missionProgress.where('profileId').equals(profileId).toArray();
  },
  ledgerEntry(profileId: string, key: string): Promise<RewardLedgerRecord | undefined> {
    return db.rewardLedger.get(`${profileId}:${key}`);
  },
  async ownedItemIds(profileId: string): Promise<Set<string>> {
    const [inv, comps, cols] = await Promise.all([
      this.inventory(profileId),
      this.companions(profileId),
      this.collections(profileId),
    ]);
    return new Set([...inv.map((i) => i.itemId), ...comps.map((c) => c.companionId), ...cols.map((c) => c.collectibleId)]);
  },
};

export const settingsRepository = {
  async get(profileId: string): Promise<Settings> {
    const row = await db.settings.get(profileId);
    return { ...DEFAULT_SETTINGS, ...stripKeys(row) };
  },
  async update(profileId: string, patch: Partial<Settings>): Promise<void> {
    const current = await this.get(profileId);
    const next: SettingsRecord = { ...current, ...patch, id: profileId, profileId };
    await db.settings.put(next);
  },
};

function stripKeys(row: SettingsRecord | undefined): Partial<Settings> {
  if (!row) return {};
  const { id: _id, profileId: _pid, ...rest } = row;
  return rest;
}

export const activityRepository = {
  add(record: ActivityRecord): Promise<number> {
    return db.activityLog.add(record);
  },
  all(profileId: string): Promise<ActivityRecord[]> {
    return db.activityLog.where('profileId').equals(profileId).toArray();
  },
  recent(profileId: string, limit: number): Promise<ActivityRecord[]> {
    return db.activityLog
      .where('[profileId+at]')
      .between([profileId, -Infinity], [profileId, Infinity])
      .reverse()
      .limit(limit)
      .toArray();
  },
  forDate(profileId: string, date: string): Promise<ActivityRecord[]> {
    return db.activityLog.where('[profileId+date]').equals([profileId, date]).toArray();
  },
};
