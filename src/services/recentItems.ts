/**
 * Remembers which items were shown most recently so practice can favour items
 * the learner has not just seen. Stored locally per profile; losing it only
 * means the next session starts without a recency bias.
 */
const MAX = 60;
const key = (profileId: string) => `jla.recent.${profileId}`;

export function loadRecent(profileId: string): string[] {
  try {
    const raw = localStorage.getItem(key(profileId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Newest first, de-duplicated, capped. */
export function rememberRecent(profileId: string, itemIds: readonly string[]): void {
  try {
    const next = [...new Set([...[...itemIds].reverse(), ...loadRecent(profileId)])].slice(0, MAX);
    localStorage.setItem(key(profileId), JSON.stringify(next));
  } catch {
    /* storage unavailable: ignore */
  }
}

const LENGTH_KEY = 'jla.sessionLength';
export const SESSION_LENGTHS = [10, 20, 30, 50] as const;
export function loadSessionLength(): number {
  try {
    const n = Number(localStorage.getItem(LENGTH_KEY));
    return (SESSION_LENGTHS as readonly number[]).includes(n) ? n : 20;
  } catch {
    return 20;
  }
}
export function saveSessionLength(n: number): void {
  try {
    localStorage.setItem(LENGTH_KEY, String(n));
  } catch {
    /* ignore */
  }
}
