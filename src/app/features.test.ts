import { describe, expect, it } from 'vitest';
import { FEATURES, SECTIONS, featureForHubPath, nextUnlocks, sectionForPath, unlockedFeatures } from './features';
import routerSource from './router.tsx?raw';

describe('navigation model', () => {
  it('starts a new learner with only lessons and settings', () => {
    expect([...unlockedFeatures(0, false)].sort()).toEqual(['lessons', 'settings']);
  });

  it('opens features as lessons are completed and never closes them', () => {
    let previous = unlockedFeatures(0, false);
    for (let n = 1; n <= 12; n++) {
      const now = unlockedFeatures(n, false);
      for (const id of previous) expect(now.has(id)).toBe(true);
      previous = now;
    }
    expect(previous.size).toBe(FEATURES.length);
  });

  it('opens everything when the learner asks', () => {
    expect(unlockedFeatures(0, true).size).toBe(FEATURES.length);
    expect(nextUnlocks(0, true)).toBeNull();
  });

  it('names what opens next', () => {
    const next = nextUnlocks(0, false)!;
    expect(next.at).toBe(1);
    expect(next.features.map((f) => f.id)).toContain('quiz');
    expect(nextUnlocks(99, false)).toBeNull();
  });

  it('puts every page in exactly one section', () => {
    expect(sectionForPath('/')).toBe('home');
    expect(sectionForPath('/learn/h1-vowels')).toBe('learn');
    expect(sectionForPath('/practice/revision')).toBe('practice');
    expect(sectionForPath('/writing/あ')).toBe('practice');
    expect(sectionForPath('/read/c-meet')).toBe('read');
    expect(sectionForPath('/collection')).toBe('you');
    for (const f of FEATURES) expect(SECTIONS.some((s) => s.id === f.section)).toBe(true);
  });

  it('links only to routes that exist', () => {
    const paths = new Set([...routerSource.matchAll(/path: '([^']+)'/g)].map((m) => `/${m[1]}`));
    for (const f of FEATURES) expect(paths.has(f.to)).toBe(true);
    expect(featureForHubPath('/learn/h1-vowels')).toBeUndefined();
    expect(featureForHubPath('/flashcards')?.id).toBe('flashcards');
  });
});
