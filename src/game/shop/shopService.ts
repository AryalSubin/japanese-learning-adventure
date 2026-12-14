import { db } from '../../database/db';
import { getActiveProfileId } from '../../database/init';
import { getCatalogItem } from './catalog';
import { getCompanion } from '../companions/definitions';
import { emptySummary, unlockItem, type GameTx } from '../rewards/rewardService';
import { rewardKeys } from '../rewards/rules';
import { levelFromXp } from '../xp/levels';
import { toLocalDateKey } from '../../utils/date';

export class ShopError extends Error {
  override name = 'ShopError';
}

export const MAX_DECORATIONS = 3;

/**
 * Buys a cosmetic item with coins. The coin deduction, ownership record and
 * ledger entry are written in one transaction; the ledger key makes a
 * double-click or retry unable to charge twice.
 */
export async function purchaseItem(itemId: string, now = Date.now()): Promise<void> {
  const profileId = getActiveProfileId();
  const item = getCatalogItem(itemId);
  if (!item) throw new ShopError('That item does not exist.');
  if (item.price === undefined || !item.unlocks.some((u) => u.type === 'shop')) {
    throw new ShopError(`${item.name} can't be bought; it is earned in the adventure.`);
  }
  const price = item.price;

  await db.transaction('rw', [db.gameState, db.rewardLedger, db.companions, db.inventory, db.collections], async () => {
    const state = await db.gameState.get(profileId);
    if (!state) throw new Error('Game state missing');
    const tx: GameTx = { profileId, now, date: toLocalDateKey(now), summary: emptySummary(levelFromXp(state.xp).level) };

    const ledgerId = `${profileId}:${rewardKeys.purchase(itemId)}`;
    const owned =
      (await db.companions.get(`${profileId}:${itemId}`)) ??
      (await db.inventory.get(`${profileId}:${itemId}`)) ??
      (await db.collections.get(`${profileId}:${itemId}`));
    if (owned || (await db.rewardLedger.get(ledgerId))) throw new ShopError(`You already own ${item.name}.`);
    if (state.coins < price) throw new ShopError(`You need ${price - state.coins} more coins for ${item.name}.`);

    state.coins -= price;
    await db.gameState.put(state);
    await db.rewardLedger.add({
      id: ledgerId,
      profileId,
      key: rewardKeys.purchase(itemId),
      reason: `Bought ${item.name}`,
      xp: 0,
      coins: -price,
      itemIds: [itemId],
      createdAt: now,
    });
    await unlockItem(tx, itemId, 'shop');
  });
}

async function requireOwnedCompanion(profileId: string, companionId: string) {
  const rec = await db.companions.get(`${profileId}:${companionId}`);
  if (!rec) throw new ShopError('You have not unlocked this companion yet.');
  return rec;
}

async function requireOwnedItem(profileId: string, itemId: string, category: string) {
  const rec = await db.inventory.get(`${profileId}:${itemId}`);
  if (!rec || rec.category !== category) throw new ShopError('You do not own this item yet.');
}

export async function setActiveCompanion(companionId: string): Promise<void> {
  const profileId = getActiveProfileId();
  if (!getCompanion(companionId)) throw new ShopError('Unknown companion.');
  await db.transaction('rw', [db.gameState, db.companions], async () => {
    await requireOwnedCompanion(profileId, companionId);
    await db.gameState.update(profileId, { activeCompanionId: companionId });
  });
}

/** Equips (or removes, with null) an outfit or accessory on a companion. */
export async function equipOnCompanion(companionId: string, slot: 'outfit' | 'accessory', itemId: string | null): Promise<void> {
  const profileId = getActiveProfileId();
  await db.transaction('rw', [db.companions, db.inventory], async () => {
    const rec = await requireOwnedCompanion(profileId, companionId);
    if (itemId) await requireOwnedItem(profileId, itemId, slot);
    if (slot === 'outfit') {
      if (itemId) rec.outfitId = itemId;
      else delete rec.outfitId;
    } else if (itemId) rec.accessoryId = itemId;
    else delete rec.accessoryId;
    await db.companions.put(rec);
  });
}

export async function renameCompanion(companionId: string, nickname: string): Promise<void> {
  const profileId = getActiveProfileId();
  const clean = nickname.trim().slice(0, 20);
  await db.transaction('rw', db.companions, async () => {
    const rec = await requireOwnedCompanion(profileId, companionId);
    if (clean) rec.nickname = clean;
    else delete rec.nickname;
    await db.companions.put(rec);
  });
}

export async function setEnvironment(environmentId: string): Promise<void> {
  const profileId = getActiveProfileId();
  await db.transaction('rw', [db.gameState, db.inventory], async () => {
    await requireOwnedItem(profileId, environmentId, 'environment');
    await db.gameState.update(profileId, { environmentId });
  });
}

/** Places or removes a decoration in the companion's garden (max three). */
export async function toggleDecoration(decorationId: string): Promise<void> {
  const profileId = getActiveProfileId();
  await db.transaction('rw', [db.gameState, db.inventory], async () => {
    await requireOwnedItem(profileId, decorationId, 'decoration');
    const state = await db.gameState.get(profileId);
    if (!state) throw new Error('Game state missing');
    const placed = state.decorationIds.includes(decorationId);
    if (!placed && state.decorationIds.length >= MAX_DECORATIONS) {
      throw new ShopError(`The garden has room for ${MAX_DECORATIONS} decorations. Remove one first.`);
    }
    state.decorationIds = placed ? state.decorationIds.filter((d) => d !== decorationId) : [...state.decorationIds, decorationId];
    await db.gameState.put(state);
  });
}
