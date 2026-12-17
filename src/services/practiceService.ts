import { getActiveProfileId } from '../database/init';
import { settingsRepository } from '../database/repositories/gameRepository';
import { getItem, getLesson, getModuleForLesson, KANA_ITEMS } from '../curriculum/registry';
import type { PracticeMode, QuestionType, QuizQuestion, RomajiAssist } from '../types/quiz';
import { buildQuiz, computeDifficulty, computeRomajiAssist, type Difficulty } from './quizEngine';
import { loadLearnerStats, type LearnerStats } from './statsService';
import { revisionPriority } from './srs';
import { formatRelativeDue } from '../utils/date';
import { loadRecent, loadSessionLength, rememberRecent } from './recentItems';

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
const learnedKatakana = (s: LearnerStats) => learnedKana(s).filter((id) => getItem(id)?.moduleId === 'katakana');
const learnedKanji = (s: LearnerStats) => [...s.learnedItemIds].filter((id) => getItem(id)?.kind === 'kanji');
const learnedWords = (s: LearnerStats) => [...s.learnedItemIds].filter((id) => getItem(id)?.kind === 'word' && !id.startsWith('punct-'));

export async function prepareLessonQuiz(lessonId: string, now = Date.now()): Promise<PreparedQuiz> {
  const lesson = getLesson(lessonId);
  if (!lesson) throw new Error(`Unknown lesson: ${lessonId}`);
  const mod = getModuleForLesson(lessonId);
  const { stats, difficulty, assist } = await context(now);
  const focus = getItem(lesson.itemIds[0]!);
  const isKana = lesson.type === 'kana' || (lesson.type === 'review' && lesson.itemIds.every((id) => KANA_IDS.has(id)));
  const isKanji = lesson.type === 'kanji' || focus?.kind === 'kanji';
  const pool = (isKanji ? learnedKanji(stats) : isKana ? learnedKana(stats) : learnedWords(stats)).filter((id) => {
    const item = getItem(id);
    // Keep yōon with yōon, single kana with single kana, and one script at a time for review mixing.
    return item?.kind === 'kana' && focus?.kind === 'kana'
      ? (item.group === 'yoon') === (focus.group === 'yoon') && item.moduleId === focus.moduleId
      : true;
  });
  // Katakana vocabulary lessons show katakana: the lesson's own script counts as known.
  const knowledge = stats.knowledge;
  const count = lesson.type === 'review' ? 15 : Math.max(8, Math.min(mod?.quiz.lessonQuestionCount ?? 12, lesson.itemIds.length * 2 + 2));
  const questions = buildQuiz({
    focusItemIds: lesson.itemIds,
    poolItemIds: lesson.type === 'review' ? [] : pool,
    count,
    stats: stats.itemStats,
    difficulty,
    focusShare: 1 - (mod?.quiz.reviewMixRatio ?? 0.25),
    now,
    knowledge,
  });
  return { questions, romajiAssist: assist, difficulty };
}

interface ModeSpec {
  types?: QuestionType[];
  source: 'kana' | 'words' | 'all' | 'katakana' | 'kanji';
  /** Fixed size; otherwise the learner's chosen session length is used. */
  count?: number;
  /** Only loanwords (★ words). */
  loanwordsOnly?: boolean;
}

const MODE_SPECS: Record<Exclude<PracticeMode, 'revision' | 'mistakes' | 'today' | 'garden'>, ModeSpec> = {
  recognition: { types: ['kana-to-romaji'], source: 'kana' },
  reverse: { types: ['romaji-to-kana'], source: 'kana' },
  mixed: { source: 'all' },
  vocabulary: { types: ['word-to-meaning', 'meaning-to-word'], source: 'words' },
  reading: { types: ['reading'], source: 'words' },
  listen: { types: ['listen'], source: 'words' },
  loanword: { types: ['decode'], source: 'words', loanwordsOnly: true },
  speed: { types: ['kana-to-romaji', 'romaji-to-kana'], source: 'kana' },
  perfect: { source: 'kana' },
  katakana: { types: ['kana-to-romaji', 'romaji-to-kana'], source: 'katakana' },
  kanji: { types: ['kanji-meaning', 'kanji-reading', 'meaning-kanji'], source: 'kanji' },
};

export async function preparePractice(mode: PracticeMode, opts: { romajiFree?: boolean } = {}, now = Date.now()): Promise<PreparedQuiz> {
  const { stats, difficulty, assist: autoAssist } = await context(now);
  const assist: RomajiAssist = opts.romajiFree ? 'none' : autoAssist;
  const kana = learnedKana(stats);
  const words = stats.readableWordIds;
  const base = { romajiAssist: assist, difficulty };
  const profileId = getActiveProfileId();
  const recentIds = loadRecent(profileId);
  const size = loadSessionLength();
  const finalize = (q: PreparedQuiz): PreparedQuiz => {
    // Remember what was asked, so the next session leans towards other items.
    if (q.questions.length > 0 && !q.timeLimitMs) rememberRecent(profileId, q.questions.map((x) => x.itemId));
    return q;
  };
  const common = { stats: stats.itemStats, difficulty, now, recentIds, retries: true, knowledge: stats.knowledge } as const;

  if (mode === 'today') {
    // Three stages: warm up on kana, read words (new and due first), then harder question types.
    if (kana.length < 3) return { ...base, questions: [], unavailable: 'Pass your first lesson to unlock this practice.' };
    const warm = Math.max(3, Math.round(size * 0.25));
    const hard = Math.max(3, Math.round(size * 0.25));
    const mid = Math.max(4, size - warm - hard);
    const stage1 = buildQuiz({ ...common, focusItemIds: [], poolItemIds: kana, count: warm, types: ['kana-to-romaji', 'romaji-to-kana'], idPrefix: 's1-' });
    const stage2 = words.length >= 4
      ? buildQuiz({ ...common, focusItemIds: [], poolItemIds: words, count: mid, types: ['word-to-meaning', 'reading', 'meaning-to-word'], idPrefix: 's2-' })
      : buildQuiz({ ...common, focusItemIds: [], poolItemIds: kana, count: mid, types: ['kana-to-romaji', 'romaji-to-kana'], idPrefix: 's2-' });
    const stage3 = words.length >= 4
      ? buildQuiz({ ...common, focusItemIds: [], poolItemIds: words, count: hard, types: ['listen', 'decode', 'meaning-to-word'], idPrefix: 's3-' })
      : [];
    // The same item may not open the next stage straight after closing the previous one.
    return finalize({ ...base, questions: [...stage1, ...stage2, ...stage3] });
  }

  if (mode === 'garden') {
    const unseen = words.filter((id) => !stats.itemStats.has(id));
    if (words.length < 4) return { ...base, questions: [], unavailable: `Learn a few more characters first. Words unlock as soon as you can read every character in them (${words.length} so far).` };
    const questions = buildQuiz({ ...common, focusItemIds: unseen.slice(0, Math.ceil(size * 0.6)), poolItemIds: words, focusShare: 0.7, count: size });
    return finalize({ ...base, questions });
  }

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
      ...common,
      focusItemIds: due,
      poolItemIds: wider,
      focusShare: 1,
      count: Math.max(due.length, Math.min(size, due.length * 2)),
    });
    return finalize({ ...base, questions });
  }

  if (mode === 'mistakes') {
    const learned = [...kana, ...learnedWords(stats), ...learnedKanji(stats)];
    const weak = learned.filter((id) => (stats.itemStats.get(id)?.incorrect ?? 0) > 0);
    if (weak.length === 0) {
      return { ...base, questions: [], unavailable: learned.length ? 'No mistakes recorded yet. Nice work! Mixed practice keeps you sharp.' : 'Pass a lesson first, then come back here to fix tricky characters.' };
    }
    const questions = buildQuiz({ ...common, focusItemIds: [], poolItemIds: learned, count: Math.round(size * 0.6), preferWeak: true });
    return finalize({ ...base, questions });
  }

  const spec = MODE_SPECS[mode];
  const allWords = spec.loanwordsOnly ? words.filter((id) => (getItem(id) as { loanword?: boolean } | undefined)?.loanword) : words;
  const pool =
    spec.source === 'kana' ? kana
      : spec.source === 'katakana' ? learnedKatakana(stats)
        : spec.source === 'kanji' ? learnedKanji(stats)
          : spec.source === 'words' ? allWords
            : [...kana, ...words, ...learnedKanji(stats)];
  const minimum = spec.source === 'words' ? 4 : 3;
  if (pool.length < minimum) {
    return {
      ...base,
      questions: [],
      unavailable:
        spec.source === 'words'
          ? `Learn a few more characters first. ${spec.loanwordsOnly ? 'Loanwords' : 'Words'} unlock as soon as you can read every character in them (${allWords.length} so far).`
          : spec.source === 'katakana'
            ? 'Pass your first katakana lesson to unlock this practice.'
            : spec.source === 'kanji'
              ? 'Pass your first kanji lesson to unlock this practice.'
              : 'Pass your first lesson to unlock this practice.',
    };
  }
  const timed = mode === 'speed' || mode === 'perfect';
  const count = mode === 'speed' ? 80 : mode === 'perfect' ? 60 : (spec.count ?? size);
  const questions = buildQuiz({ ...common, retries: !timed, focusItemIds: [], poolItemIds: pool, count, ...(spec.types ? { types: spec.types } : {}) });
  return finalize({
    ...base,
    questions,
    ...(mode === 'speed' ? { timeLimitMs: 60_000 } : {}),
    ...(mode === 'perfect' ? { stopOnMistake: true } : {}),
  });
}
