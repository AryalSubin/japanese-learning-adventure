import { useMemo } from 'react';
import { useCompletedLessons, useSettingsLoaded } from './useLiveData';
import { FEATURES, nextUnlocks, unlockedFeatures, type Feature, type FeatureId, type SectionId } from '../app/features';
import { settingsRepository } from '../database/repositories/gameRepository';
import { getActiveProfileId } from '../database/init';

export interface FeatureView {
  loaded: boolean;
  lessonsCompleted: number;
  unlocked: ReadonlySet<FeatureId>;
  /** Unlocked but not opened yet: shows a "New" dot. */
  fresh: ReadonlySet<FeatureId>;
  /** Unlocked but its "new feature" note has not been shown yet. */
  unannounced: Feature[];
  next: ReturnType<typeof nextUnlocks>;
  isSectionVisible: (id: SectionId) => boolean;
  /** First unlocked feature of a section, where its nav item leads. */
  sectionHome: (id: SectionId) => string | undefined;
  sectionHasNew: (id: SectionId) => boolean;
  showAll: boolean;
  onboardingDone: boolean;
}

export function useFeatures(): FeatureView {
  const settings = useSettingsLoaded();
  const completed = useCompletedLessons();

  return useMemo(() => {
    const loaded = Boolean(settings && completed);
    const lessonsCompleted = completed?.size ?? 0;
    const showAll = settings?.showAllFeatures ?? false;
    const unlocked = loaded ? unlockedFeatures(lessonsCompleted, showAll) : unlockedFeatures(0, false);
    const seen = new Set(settings?.featuresSeen ?? []);
    const announced = new Set(settings?.featuresAnnounced ?? []);
    // Until the stored lists exist (first run, or an update from an older
    // version), nothing counts as new.
    const tracking = Boolean(settings?.featuresSeen && settings.featuresAnnounced);
    const fresh = new Set(tracking ? [...unlocked].filter((id) => !seen.has(id)) : []);
    const unannounced = tracking ? FEATURES.filter((f) => unlocked.has(f.id) && !announced.has(f.id)) : [];
    const inSection = (id: SectionId) => FEATURES.filter((f) => f.section === id && unlocked.has(f.id));
    return {
      loaded,
      lessonsCompleted,
      unlocked,
      fresh,
      unannounced,
      next: nextUnlocks(lessonsCompleted, showAll),
      isSectionVisible: (id) => id === 'home' || inSection(id).length > 0,
      sectionHome: (id) => (id === 'home' ? '/' : inSection(id)[0]?.to),
      sectionHasNew: (id) => inSection(id).some((f) => fresh.has(f.id)),
      showAll,
      onboardingDone: settings?.onboardingDone ?? true,
    };
  }, [settings, completed]);
}

const profile = () => getActiveProfileId();

async function addTo(key: 'featuresSeen' | 'featuresAnnounced', ids: readonly FeatureId[]) {
  const current = await settingsRepository.get(profile());
  const list = new Set(current[key] ?? []);
  const before = list.size;
  ids.forEach((id) => list.add(id));
  if (list.size !== before) await settingsRepository.update(profile(), { [key]: [...list] });
}

export const featureActions = {
  markSeen: (ids: readonly FeatureId[]) => addTo('featuresSeen', ids),
  markAnnounced: (ids: readonly FeatureId[]) => addTo('featuresAnnounced', ids),
  /**
   * Starts tracking unlocks. Everything already open counts as known, so a
   * learner who updates from an older version is not shown a pile of notes,
   * and the welcome guide is only for learners who have not started.
   */
  async initialise(unlocked: ReadonlySet<FeatureId>, lessonsCompleted: number) {
    const current = await settingsRepository.get(profile());
    if (current.featuresSeen && current.featuresAnnounced) return;
    const ids = [...unlocked];
    await settingsRepository.update(profile(), {
      featuresSeen: current.featuresSeen ?? ids,
      featuresAnnounced: current.featuresAnnounced ?? ids,
      onboardingDone: current.onboardingDone || lessonsCompleted > 0,
    });
  },
  finishOnboarding: () => settingsRepository.update(profile(), { onboardingDone: true }),
  replayOnboarding: () => settingsRepository.update(profile(), { onboardingDone: false }),
  async setShowAll(on: boolean) {
    // Opening everything by choice is not a surprise: no notes, no dots.
    await settingsRepository.update(profile(), on ? { showAllFeatures: true, featuresAnnounced: FEATURES.map((f) => f.id), featuresSeen: FEATURES.map((f) => f.id) } : { showAllFeatures: false });
  },
};
