import { getActiveProfileId } from '../database/init';
import { settingsRepository } from '../database/repositories/gameRepository';
import { getItem, getLesson, getModuleForLesson, KANA_ITEMS } from '../curriculum/registry';
import type { PracticeMode, QuestionType, QuizQuestion, RomajiAssist } from '../types/quiz';
import { buildQuiz, computeDifficulty, computeRomajiAssist, type Difficulty } from './quizEngine';
import { loadLearnerStats, type LearnerStats } from './statsService';
import { revisionPriority } from './srs';
import { formatRelativeDue } from '../utils/date';

export interface PreparedQuiz {
  questions: QuizQuestion[];
  romajiAssist: RomajiAssist;
  difficulty: Difficulty;
  /** Explanation when a session can't be built yet (e.g. nothing learned). */
  unavailable?: string;
  timeLimitMs?: number;
  stopOnMistake?: boolean;
}

const KANA_IDS = new Set(KANA_ITEMS.map((k) => k.id));

async function context(now: number) {
  const profileId = getActiveProfileId();
  const [stats, settings] = await Promise.all([loadLearnerStats(profileId, now), settingsRepository.get(profileId)]);
  const snapshot = { kanaLearned: stats.kanaLearned, recentAccuracy: stats.recentAccuracy };
  return { stats, settings, difficulty: computeDifficulty(snapshot), assist: computeRomajiAssist(settings.romajiMode, snapshot) };
}

const learnedKana = (s: LearnerStats) => [...s.learnedItemIds].filter((id) => KANA_IDS.has(id));
const learnedWords = (s: LearnerStats) => [...s.learnedItemIds].filter((id) => !KANA_IDS.has(id) && !id.startsWith('punct-'));

export async function prepareLessonQuiz(lessonId: string, now = Date.now()): Promise<PreparedQuiz> {
  const lesson = getLesson(lessonId);
  if (!lesson) throw new Error(`Unknown lesson: ${lessonId}`);
  const mod = getModuleForLesson(lessonId);
  const { stats, difficulty, assist } = await context(now);
  const isKana = lesson.type === 'kana' || (lesson.type === 'review' && lesson.itemIds.every((id) => KANA_IDS.has(id)));
  const pool = (isKana ? learnedKana(stats) : learnedWords(stats)).filter((id) => {
    const item = getItem(id);
    const focus = getItem(lesson.itemIds[0]!);
    // Keep yōon with yōon, single kana with single kana for review mixing.
    return item?.kind === 'kana' && focus?.kind === 'kana' ? (item.group === 'yoon') === (focus.group === 'yoon') : true;
  });
  const count = lesson.type === 'review' ? 15 : Math.max(8, Math.min(mod?.quiz.lessonQuestionCount ?? 12, lesson.itemIds.length * 2 + 2));
  const questions = buildQuiz({
    focusItemIds: lesson.itemIds,
    poolItemIds: lesson.type === 'review' ? [] : pool,
    count,
    stats: stats.itemStats,
    difficulty,
    focusShare: 1 - (mod?.quiz.reviewMixRatio ?? 0.25),
    now,
  });
  return { questions, romajiAssist: assist, difficulty };
}

interface ModeSpec {
  types?: QuestionType[];
  source: 'kana' | 'words' | 'all';
  count: number;
}

const MODE_SPECS: Record<Exclude<PracticeMode, 'revision' | 'mistakes'>, ModeSpec> = {
  recognition: { types: ['kana-to-romaji'], source: 'kana', count: 12 },
  reverse: { types: ['romaji-to-kana'], source: 'kana', count: 12 },
  mixed: { source: 'all', count: 15 },
  vocabulary: { types: ['word-to-meaning'], source: 'words', count: 10 },
  reading: { types: ['reading'], source: 'words', count: 10 },
  speed: { types: ['kana-to-romaji', 'romaji-to-kana'], source: 'kana', count: 80 },
  perfect: { source: 'kana', count: 60 },
};

export async function preparePractice(mode: PracticeMode, opts: { romajiFree?: boolean } = {}, now = Date.now()): Promise<PreparedQuiz> {
  const { stats, difficulty, assist: autoAssist } = await context(now);
  const assist: RomajiAssist = opts.romajiFree ? 'none' : autoAssist;
  const kana = learnedKana(stats);
  const words = stats.readableWordIds;
  const base = { romajiAssist: assist, difficulty };

  if (mode === 'revision') {
    const due = [...stats.itemStats.values()]
      .filter((s) => s.dueAt !== undefined && s.dueAt <= now && getItem(s.itemId))
      .sort((a, b) => revisionPriority(b, now) - revisionPriority(a, now))
      .slice(0, 15)
      .map((s) => s.itemId);
    if (due.length === 0) {
      const next = [...stats.itemStats.values()].filter((s) => s.dueAt !== undefined).sort((a, b) => a.dueAt! - b.dueAt!)[0];
      return {
        ...base,
        questions: [],
        unavailable: next
          ? `Nothing is due right now. Your next review is ${formatRelativeDue(next.dueAt!, now)}. Try Mistake revision or Mixed practice meanwhile.`
          : 'Revision starts once you have passed your first lesson.',
      };
    }
    // Questions only about due items; distractors from everything learned.
    const wider = [...new Set([...stats.learnedItemIds, ...words])].filter((id) => !due.includes(id));
    const questions = buildQuiz({
      focusItemIds: due,
      poolItemIds: wider,
      focusShare: 1,
      count: Math.max(due.length, Math.min(15, due.length * 2)),
      stats: stats.itemStats,
      difficulty,
      now,
    });
    return { ...base, questions };
  }

  if (mode === 'mistakes') {
    const learned = [...kana, ...learnedWords(stats)];
    const weak = learned.filter((id) => (stats.itemStats.get(id)?.incorrect ?? 0) > 0);
    if (weak.length === 0) {
      return { ...base, questions: [], unavailable: learned.length ? 'No mistakes recorded yet. Nice work! Mixed practice keeps you sharp.' : 'Pass a lesson first, then come back here to fix tricky characters.' };
    }
    const questions = buildQuiz({ focusItemIds: [], poolItemIds: learned, count: 12, stats: stats.itemStats, difficulty, preferWeak: true, now });
    return { ...base, questions };
  }

  const spec = MODE_SPECS[mode];
  const pool = spec.source === 'kana' ? kana : spec.source === 'words' ? words : [...kana, ...words];
  const minimum = spec.source === 'words' ? 4 : 3;
  if (pool.length < minimum) {
    return {
      ...base,
      questions: [],
      unavailable:
        spec.source === 'words'
          ? `Learn a few more characters first. Words unlock as soon as you can read every character in them (${words.length} so far).`
          : 'Pass your first lesson to unlock this practice.',
    };
  }
  const questions = buildQuiz({ focusItemIds: [], poolItemIds: pool, count: spec.count, stats: stats.itemStats, difficulty, ...(spec.types ? { types: spec.types } : {}), now });
  return {
    ...base,
    questions,
    ...(mode === 'speed' ? { timeLimitMs: 60_000 } : {}),
    ...(mode === 'perfect' ? { stopOnMistake: true } : {}),
  };
}
