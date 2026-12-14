import { db } from './db';
import { DEFAULT_SETTINGS } from '../types/settings';
import { STARTER_COMPANION_ID } from '../game/companions/definitions';
import { STARTER_ITEM_IDS } from '../game/shop/catalog';

/**
 * Single learner profile for now. All records are keyed by profileId so
 * multiple profiles can be added later without a schema change.
 */
export const DEFAULT_PROFILE_ID = 'default';

let activeProfileId = DEFAULT_PROFILE_ID;
export const getActiveProfileId = () => activeProfileId;
export const setActiveProfileId = (id: string) => {
  activeProfileId = id;
};

/** Creates any missing default records. Safe to run on every start (idempotent). */
export async function ensureProfile(profileId: string = getActiveProfileId()): Promise<void> {
  const now = Date.now();
  await db.transaction('rw', [db.profiles, db.gameState, db.settings, db.companions, db.inventory], async () => {
    if (!(await db.profiles.get(profileId))) {
      await db.profiles.add({ id: profileId, name: 'Learner', createdAt: now, updatedAt: now });
    }
    if (!(await db.gameState.get(profileId))) {
      await db.gameState.add({
        id: profileId,
        profileId,
        xp: 0,
        coins: 0,
        totalCoinsEarned: 0,
        streakCurrent: 0,
        streakLongest: 0,
        streakFreezes: 0,
        activeCompanionId: STARTER_COMPANION_ID,
        environmentId: 'env-spring',
        decorationIds: [],
      });
    }
    if (!(await db.settings.get(profileId))) {
      await db.settings.add({ id: profileId, profileId, ...DEFAULT_SETTINGS });
    }
    const starterCompanion = `${profileId}:${STARTER_COMPANION_ID}`;
    if (!(await db.companions.get(starterCompanion))) {
      await db.companions.add({
        id: starterCompanion,
        profileId,
        companionId: STARTER_COMPANION_ID,
        unlockedAt: now,
        source: 'starter',
        affection: 0,
      });
    }
    for (const itemId of STARTER_ITEM_IDS) {
      const id = `${profileId}:${itemId}`;
      if (!(await db.inventory.get(id))) {
        await db.inventory.add({ id, profileId, itemId, category: 'environment', acquiredAt: now, source: 'starter' });
      }
    }
  });
}

export type StorageStatus = 'persisted' | 'best-effort' | 'unsupported';

/** Asks the browser not to evict our data under storage pressure. */
export async function requestPersistentStorage(): Promise<StorageStatus> {
  try {
    if (!navigator.storage?.persist) return 'unsupported';
    if (await navigator.storage.persisted()) return 'persisted';
    return (await navigator.storage.persist()) ? 'persisted' : 'best-effort';
  } catch {
    return 'unsupported';
  }
}

export class DatabaseUnavailableError extends Error {
  constructor(cause: unknown) {
    super(
      'Your browser blocked local storage (IndexedDB), so progress cannot be saved. ' +
        'Private/incognito windows and some privacy settings do this. Open the app in a normal window to continue.',
    );
    this.name = 'DatabaseUnavailableError';
    this.cause = cause;
  }
}

/** Opens the database (running migrations) and creates default records. */
export async function initDatabase(): Promise<void> {
  try {
    await db.open();
  } catch (error) {
    throw new DatabaseUnavailableError(error);
  }
  await ensureProfile();
}
