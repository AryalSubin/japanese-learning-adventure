import type { Chapter, CurriculumModule, Lesson } from '../../types/curriculum';
import { GRAMMAR_POINTS, getGrammarPoint } from './points';

/**
 * Grammar track: one lesson per grammar point, in four chapters. Lessons have
 * no learning items of their own; progress is the lesson's exercise score.
 */
const CHAPTERS_DEF = [
  { id: 'gr1-first-sentences', title: 'First sentences', region: 'Tea Garden', regionJa: 'ちゃにわ', points: ['g-desu', 'g-ka', 'g-no-mo', 'g-kore'],
    description: 'Say what things are, ask questions, say “not”, “too” and “mine”, and point at things.' },
  { id: 'gr2-where-what', title: 'Where things are', region: 'Lantern Street', regionJa: 'ちょうちんどおり', points: ['g-imasu', 'g-ga', 'g-adj'],
    description: 'There is…, は and が, and describing things with adjectives.' },
  { id: 'gr3-actions', title: 'Doing things', region: 'Station Square', regionJa: 'えきまえひろば', points: ['g-wo', 'g-de-ni', 'g-to'],
    description: 'Polite verbs, objects, places, transport, times and company.' },
  { id: 'gr4-stories', title: 'Stories and plans', region: 'Riverside Café', regionJa: 'かわべのカフェ', points: ['g-past', 'g-suki', 'g-te'],
    description: 'Talk about yesterday, what you like and want, and invite friends.' },
] as const;

const lessons: Lesson[] = [];
const chapters: Chapter[] = CHAPTERS_DEF.map((def, i) => {
  const ids = def.points.map((pid) => {
    const point = getGrammarPoint(pid);
    if (!point) throw new Error(`Unknown grammar point ${pid}`);
    const lesson: Lesson = {
      id: `gr-${pid.slice(2)}`,
      moduleId: 'grammar',
      chapterId: def.id,
      type: 'grammar',
      title: point.title,
      summary: point.summary,
      itemIds: [],
      grammarId: pid,
    };
    lessons.push(lesson);
    return lesson.id;
  });
  return {
    id: def.id, order: 30 + i, moduleId: 'grammar', title: def.title, region: def.region, regionJa: def.regionJa,
    theme: 'village', description: def.description, lessonIds: ids, reward: { xp: 250, coins: 120, itemIds: [] },
  };
});

export const grammarModule: CurriculumModule = {
  id: 'grammar',
  title: 'Grammar',
  trackLabel: 'Grammar',
  description: 'Short lessons that build real sentences step by step, each followed by practice with explanations.',
  items: [],
  lessons,
  chapters,
  quiz: { lessonQuestionCount: 6, passThreshold: 0.7, reviewMixRatio: 0 },
  revision: { sessionSize: 10 },
  requires: ['hiragana'],
  unlockAfter: ['ch2-whispering-forest'],
};

export { GRAMMAR_POINTS };
