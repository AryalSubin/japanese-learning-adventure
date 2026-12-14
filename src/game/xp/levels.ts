/**
 * Player level curve. Level n → n+1 needs 100 + 50·(n−1) XP, so early levels
 * come quickly and later ones take steadily longer.
 */
export function xpToNextLevel(level: number): number {
  return 100 + 50 * (level - 1);
}

/** Total XP required to reach `level` from zero. */
export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let l = 1; l < level; l++) total += xpToNextLevel(l);
  return total;
}

export interface LevelInfo {
  level: number;
  /** XP earned inside the current level. */
  intoLevel: number;
  /** XP needed to finish the current level. */
  needed: number;
  /** 0..1 progress through the current level. */
  progress: number;
}

export function levelFromXp(xp: number): LevelInfo {
  const safe = Math.max(0, Math.floor(xp));
  let level = 1;
  let remaining = safe;
  while (remaining >= xpToNextLevel(level)) {
    remaining -= xpToNextLevel(level);
    level++;
  }
  const needed = xpToNextLevel(level);
  return { level, intoLevel: remaining, needed, progress: remaining / needed };
}

/** Coins granted once when reaching a level (milestones give extra). */
export function levelUpCoins(level: number): number {
  return level % 5 === 0 ? 100 : 25;
}

/** Streak protection tokens granted at milestone levels. */
export function levelUpStreakFreezes(level: number): number {
  return level % 5 === 0 ? 1 : 0;
}
