import type { IconName } from '../components/shared/Icon';

/**
 * Navigation model (pure).
 *
 * The app is organised into five sections a beginner can tell apart by intent:
 *   Home      what to do today
 *   Learn     new material (lessons, the journey map, the kana chart)
 *   Practice  strengthen what you know (daily session, quizzes, flashcards, writing)
 *   Read      conversations
 *   You       progress, pets, settings
 *
 * Features open one by one as lessons are completed, so a new learner first
 * sees only Home and Lessons and the app grows with them. Unlocks are
 * navigation only: a locked feature's page still works if opened by link,
 * and "Show every section" in Settings opens everything at once.
 */
export type SectionId = 'home' | 'learn' | 'practice' | 'read' | 'you';
export type FeatureId = 'lessons' | 'map' | 'chart' | 'daily' | 'quiz' | 'flashcards' | 'writing' | 'read' | 'progress' | 'pets' | 'settings';

export interface Section {
  id: SectionId;
  label: string;
  /** Uses only kana the learner meets early. */
  ja: string;
  icon: IconName;
  /** Where the section's nav item leads. Sections with features go to the first unlocked one. */
  to?: string;
}

export interface Feature {
  id: FeatureId;
  section: SectionId;
  to: string;
  label: string;
  ja: string;
  icon: IconName;
  /** One line on what it is for, shown when it unlocks. */
  blurb: string;
  /** Lessons completed (any track) before it appears. */
  unlockAt: number;
}

export const SECTIONS: readonly Section[] = [
  { id: 'home', label: 'Home', ja: 'いえ', icon: 'home', to: '/' },
  { id: 'learn', label: 'Learn', ja: 'まなぶ', icon: 'learn' },
  { id: 'practice', label: 'Practice', ja: 'れんしゅう', icon: 'practice' },
  { id: 'read', label: 'Read', ja: 'よむ', icon: 'book' },
  { id: 'you', label: 'You', ja: 'わたし', icon: 'user' },
];

/** In display order within each section. */
export const FEATURES: readonly Feature[] = [
  { id: 'lessons', section: 'learn', to: '/learn', label: 'Lessons', ja: 'まなぶ', icon: 'learn', unlockAt: 0, blurb: 'New characters and words, one short lesson at a time.' },
  { id: 'map', section: 'learn', to: '/adventure', label: 'Map', ja: 'ちず', icon: 'map', unlockAt: 5, blurb: 'Your journey so far, region by region. Each chapter you finish opens a new place.' },
  { id: 'chart', section: 'learn', to: '/chart', label: 'Kana chart', ja: 'ひょう', icon: 'chart', unlockAt: 1, blurb: 'Every character on one page, with the ones you know marked. Tap any to hear it.' },

  { id: 'daily', section: 'practice', to: '/daily', label: 'Today', ja: 'きょう', icon: 'sun', unlockAt: 2, blurb: 'A 10–20 minute session picked for you: reviews, a little new material and a short read.' },
  { id: 'quiz', section: 'practice', to: '/practice', label: 'Quizzes', ja: 'クイズ', icon: 'practice', unlockAt: 1, blurb: 'Quick quizzes on what you have learned. Mistakes come back until they stick.' },
  { id: 'flashcards', section: 'practice', to: '/flashcards', label: 'Flashcards', ja: 'カード', icon: 'cards', unlockAt: 2, blurb: 'Flip cards and grade yourself. Cards return just before you would forget them.' },
  { id: 'writing', section: 'practice', to: '/writing', label: 'Writing', ja: 'かく', icon: 'brush', unlockAt: 3, blurb: 'Watch the stroke order, then trace and write each character yourself.' },

  { id: 'read', section: 'read', to: '/read', label: 'Read', ja: 'よむ', icon: 'book', unlockAt: 6, blurb: 'Short conversations between friends, using only what you can read so far.' },

  { id: 'progress', section: 'you', to: '/progress', label: 'Progress', ja: 'きろく', icon: 'progress', unlockAt: 1, blurb: 'Your streak, accuracy and which characters need another look.' },
  { id: 'pets', section: 'you', to: '/collection', label: 'Pets', ja: 'なかま', icon: 'paw', unlockAt: 4, blurb: 'Meet study pets and spend the coins you earn on outfits and items.' },
  { id: 'settings', section: 'you', to: '/settings', label: 'Settings', ja: 'せってい', icon: 'settings', unlockAt: 0, blurb: 'Sound, voice, reading help and your saved data.' },
];

export const ALL_FEATURE_IDS: readonly FeatureId[] = FEATURES.map((f) => f.id);

export const getFeature = (id: FeatureId): Feature => FEATURES.find((f) => f.id === id)!;
export const getSection = (id: SectionId): Section => SECTIONS.find((s) => s.id === id)!;

export function unlockedFeatures(lessonsCompleted: number, showAll: boolean): Set<FeatureId> {
  return new Set(FEATURES.filter((f) => showAll || lessonsCompleted >= f.unlockAt).map((f) => f.id));
}

/** Features that open next, all sharing the lowest unlock threshold still ahead. */
export function nextUnlocks(lessonsCompleted: number, showAll: boolean): { features: Feature[]; at: number } | null {
  if (showAll) return null;
  const ahead = FEATURES.filter((f) => f.unlockAt > lessonsCompleted);
  if (ahead.length === 0) return null;
  const at = Math.min(...ahead.map((f) => f.unlockAt));
  return { features: ahead.filter((f) => f.unlockAt === at), at };
}

export function featuresIn(section: SectionId): Feature[] {
  return FEATURES.filter((f) => f.section === section);
}

/** Which section a path belongs to, for highlighting the navigation. */
export function sectionForPath(pathname: string): SectionId {
  if (pathname === '/') return 'home';
  const first = '/' + (pathname.split('/')[1] ?? '');
  if (first === '/writing') return 'practice';
  return FEATURES.find((f) => f.to === first)?.section ?? 'home';
}

/** The feature whose hub page is exactly this path (not a lesson, quiz or reading inside it). */
export function featureForHubPath(pathname: string): Feature | undefined {
  const path = pathname.replace(/\/$/, '') || '/';
  return FEATURES.find((f) => f.to === path);
}
