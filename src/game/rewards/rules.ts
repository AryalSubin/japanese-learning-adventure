/**
 * Reward amounts and reward keys in one place, so reward calculation is never
 * duplicated across features.
 *
 * Every reward has a key. A key is granted at most once (see rewardService),
 * which is what makes rewards idempotent: refreshing, reopening a completed
 * lesson or double-clicking can never pay twice.
 */
export const REWARDS = {
  itemLearned: { xp: 5, coins: 1 },
  lessonComplete: { xp: 50, coins: 25 },
  reviewLessonComplete: { xp: 80, coins: 40 },
  lessonPerfect: { xp: 20, coins: 10 },
  /** XP per correct answer in practice / failed lesson attempts. */
  xpPerCorrect: 2,
  practicePerfectBonus: { xp: 10, coins: 0 },
  practiceCoins: 5,
  /** Practice sessions per day that also pay coins. */
  practiceCoinSessionsPerDay: 6,
  /** Cap on XP from repeatable practice per day. */
  practiceXpPerDay: 400,
  revisionSession: { xp: 20, coins: 10 },
  revisionSessionsPerDay: 3,
  writingFirst: { xp: 10, coins: 5 },
  writingExcellent: { xp: 15, coins: 10 },
  writingSessionXp: 4,
  writingSessionsPerDay: 25,
  challengeCoins: 10,
  challengesPerDay: 5,
  mapCollectible: { xp: 15, coins: 10 },
  streakMilestones: [
    { days: 3, xp: 30, coins: 20, freezes: 0 },
    { days: 7, xp: 60, coins: 50, freezes: 1 },
    { days: 14, xp: 100, coins: 80, freezes: 1 },
    { days: 30, xp: 200, coins: 150, freezes: 2 },
  ],
  maxStreakFreezes: 3,
} as const;

export const rewardKeys = {
  itemLearned: (itemId: string) => `learn:${itemId}`,
  lessonComplete: (lessonId: string) => `lesson:${lessonId}:complete`,
  lessonPerfect: (lessonId: string) => `lesson:${lessonId}:perfect`,
  attempt: (attemptId: string) => `attempt:${attemptId}`,
  practiceCoins: (date: string, n: number) => `practice-coins:${date}:${n}`,
  revision: (date: string, n: number) => `revision:${date}:${n}`,
  writingFirst: (itemId: string, mode: string) => `writing:${itemId}:${mode}:first`,
  writingExcellent: (itemId: string, mode: string) => `writing:${itemId}:${mode}:excellent`,
  writingSession: (date: string, n: number) => `writing-session:${date}:${n}`,
  challenge: (date: string, n: number) => `challenge:${date}:${n}`,
  achievement: (id: string) => `achievement:${id}`,
  mission: (date: string, id: string) => `mission:${date}:${id}`,
  chapter: (chapterId: string) => `chapter:${chapterId}:complete`,
  level: (level: number) => `level:${level}`,
  streak: (days: number) => `streak:${days}`,
  collectible: (id: string) => `collectible:${id}`,
  purchase: (id: string) => `purchase:${id}`,
} as const;
