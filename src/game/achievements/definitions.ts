import type { AchievementDefinition } from '../../types/game';

const has = (set: ReadonlySet<string>, id: string) => (set.has(id) ? 1 : 0);

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: 'first-steps', title: 'First steps', icon: '👣',
    description: 'Complete your first lesson.',
    reward: { xp: 20, coins: 20 },
    progress: (s) => [Math.min(s.lessonsCompleted, 1), 1],
  },
  {
    id: 'first-five', title: 'First five', icon: '🖐️',
    description: 'Learn 5 characters.',
    reward: { xp: 20, coins: 20 },
    progress: (s) => [Math.min(s.kanaLearned, 5), 5],
  },
  {
    id: 'perfect-start', title: 'Perfect start', icon: '🎯',
    description: 'Score 100% on a quiz of at least 5 questions.',
    reward: { xp: 30, coins: 30 },
    progress: (s) => [Math.min(s.perfectQuizzes, 1), 1],
  },
  {
    id: 'kana-explorer', title: 'Kana explorer', icon: '🧭',
    description: 'Learn 23 of the 46 basic hiragana. Ponta the tanuki joins you.',
    reward: { xp: 50, coins: 50, itemIds: ['companion-ponta'] },
    progress: (s) => [Math.min(s.basicKanaLearned, 23), 23],
  },
  {
    id: 'hiragana-hero', title: 'Hiragana hero', icon: '🏯',
    description: 'Learn all 46 basic hiragana. A little dragon wants to meet you.',
    reward: { xp: 100, coins: 100, itemIds: ['companion-ryu'] },
    progress: (s) => [Math.min(s.basicKanaLearned, 46), 46],
  },
  {
    id: 'voiced-voyager', title: 'Voiced voyager', icon: '🌲',
    description: 'Complete the Whispering Forest.',
    reward: { xp: 80, coins: 60 },
    progress: (s) => [has(s.completedChapterIds, 'ch2-whispering-forest'), 1],
  },
  {
    id: 'temple-scholar', title: 'Temple scholar', icon: '⛩️',
    description: 'Complete the Ancient Temple.',
    reward: { xp: 80, coins: 60 },
    progress: (s) => [has(s.completedChapterIds, 'ch3-ancient-temple'), 1],
  },
  {
    id: 'echo-master', title: 'Echo master', icon: '🏔️',
    description: 'Complete the Mountain of Echoes.',
    reward: { xp: 80, coins: 60 },
    progress: (s) => [has(s.completedChapterIds, 'ch4-mountain-of-echoes'), 1],
  },
  {
    id: 'reading-rookie', title: 'Reading rookie', icon: '📖',
    description: 'Read 10 Japanese words or sentences correctly. Unlocks reading glasses.',
    reward: { xp: 30, coins: 30, itemIds: ['acc-glasses'] },
    progress: (s) => [Math.min(s.readingAnswersCorrect, 10), 10],
  },
  {
    id: 'kyoto-reader', title: 'Kyoto reader', icon: '🏮',
    description: 'Complete the Kyoto Reading District.',
    reward: { xp: 150, coins: 120 },
    progress: (s) => [has(s.completedChapterIds, 'ch5-kyoto-reading'), 1],
  },
  {
    id: 'dedicated-learner', title: 'Dedicated learner', icon: '🔥',
    description: 'Study on 3 days in a row.',
    reward: { xp: 40, coins: 40 },
    progress: (s) => [Math.min(s.streakLongest, 3), 3],
  },
  {
    id: 'week-warrior', title: 'Week warrior', icon: '📅',
    description: 'Study on 7 days in a row.',
    reward: { xp: 80, coins: 80 },
    progress: (s) => [Math.min(s.streakLongest, 7), 7],
  },
  {
    id: 'moon-cycle', title: 'Full moon', icon: '🌕',
    description: 'Study on 30 days in a row.',
    reward: { xp: 200, coins: 200 },
    progress: (s) => [Math.min(s.streakLongest, 30), 30],
  },
  {
    id: 'memory-master', title: 'Memory master', icon: '🧠',
    description: 'Get 20 items to "Strong" or "Mastered" through spaced reviews. Kohaku the koi appears.',
    reward: { xp: 100, coins: 80, itemIds: ['companion-koi'] },
    progress: (s) => [Math.min(s.masteredItems, 20), 20],
  },
  {
    id: 'writing-apprentice', title: 'Writing apprentice', icon: '🖌️',
    description: 'Finish your first writing practice. Usa the moon rabbit joins you.',
    reward: { xp: 20, coins: 20, itemIds: ['companion-usa'] },
    progress: (s) => [Math.min(s.writingSessions, 1), 1],
  },
  {
    id: 'calligrapher', title: 'Calligrapher', icon: '✒️',
    description: 'Earn two stars or more in 15 writing practices.',
    reward: { xp: 80, coins: 60 },
    progress: (s) => [Math.min(s.goodWritingSessions, 15), 15],
  },
  {
    id: 'perfectionist', title: 'Perfectionist', icon: '💯',
    description: 'Score 100% on 10 quizzes.',
    reward: { xp: 80, coins: 60 },
    progress: (s) => [Math.min(s.perfectQuizzes, 10), 10],
  },
  {
    id: 'speed-star', title: 'Speed star', icon: '⚡',
    description: 'Score 150 points in a speed challenge. Unlocks the shadow garb.',
    reward: { xp: 50, coins: 50, itemIds: ['outfit-ninja'] },
    progress: (s) => [Math.min(s.bestSpeedScore, 150), 150],
  },
  {
    id: 'collector', title: 'Collector', icon: '🎴',
    description: 'Own 5 collectible cards.',
    reward: { xp: 50, coins: 50 },
    progress: (s) => [Math.min(s.collectiblesOwned, 5), 5],
  },
  {
    id: 'mission-maker', title: 'Mission maker', icon: '📜',
    description: 'Complete 10 daily missions.',
    reward: { xp: 60, coins: 60 },
    progress: (s) => [Math.min(s.missionsCompleted, 10), 10],
  },
  {
    id: 'level-ten', title: 'Seasoned traveller', icon: '🎒',
    description: 'Reach player level 10.',
    reward: { xp: 0, coins: 150 },
    progress: (s) => [Math.min(s.level, 10), 10],
  },
];

export function getAchievement(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}
