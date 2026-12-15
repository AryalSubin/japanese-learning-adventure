import type { AnswerRecord, QuizKind, QuizQuestion, QuizResult, RomajiAssist } from '../../types/quiz';

/** Longest time counted for one answer, so idle time doesn't inflate study time. */
export const MAX_COUNTED_RESPONSE_MS = 30_000;

export interface QuizSessionState {
  questions: QuizQuestion[];
  index: number;
  answers: AnswerRecord[];
  /** Index of the choice picked for the current question, during feedback. */
  selected: number | null;
  phase: 'answering' | 'feedback' | 'done';
  questionStartedAt: number;
  startedAt: number;
  hintShown: boolean;
}

export type QuizAction =
  /** `requeue`: append the question's second-chance version when the answer is wrong. */
  | { type: 'answer'; choice: number; now: number; requeue?: boolean }
  | { type: 'next'; now: number }
  | { type: 'show-hint' }
  | { type: 'finish' };

export function initQuizSession(questions: QuizQuestion[], now: number): QuizSessionState {
  return {
    questions,
    index: 0,
    answers: [],
    selected: null,
    phase: questions.length === 0 ? 'done' : 'answering',
    questionStartedAt: now,
    startedAt: now,
    hintShown: false,
  };
}

export function quizReducer(state: QuizSessionState, action: QuizAction): QuizSessionState {
  switch (action.type) {
    case 'answer': {
      if (state.phase !== 'answering') return state;
      const q = state.questions[state.index];
      if (!q || action.choice < 0 || action.choice >= q.choices.length) return state;
      const correct = action.choice === q.correctIndex;
      const answer: AnswerRecord = {
        questionId: q.id,
        itemId: q.itemId,
        type: q.type,
        chosenItemId: q.choices[action.choice]!.itemId,
        correct,
        responseMs: Math.min(MAX_COUNTED_RESPONSE_MS, Math.max(0, action.now - state.questionStartedAt)),
        usedHint: state.hintShown,
      };
      const queued = state.questions.some((x) => x.isRetry && x.itemId === q.itemId);
      const questions =
        !correct && action.requeue && q.retry && !q.isRetry && !queued ? [...state.questions, q.retry] : state.questions;
      return { ...state, questions, answers: [...state.answers, answer], selected: action.choice, phase: 'feedback' };
    }
    case 'next': {
      if (state.phase !== 'feedback') return state;
      const nextIndex = state.index + 1;
      if (nextIndex >= state.questions.length) return { ...state, phase: 'done', selected: null };
      return { ...state, index: nextIndex, selected: null, phase: 'answering', questionStartedAt: action.now, hintShown: false };
    }
    case 'show-hint':
      return state.phase === 'answering' ? { ...state, hintShown: true } : state;
    case 'finish':
      return { ...state, phase: 'done', selected: null };
  }
}

export function toQuizResult(
  state: QuizSessionState,
  meta: { kind: QuizKind; lessonId?: string | undefined; romajiAssist: RomajiAssist; now: number },
): QuizResult {
  const total = state.answers.length;
  const correct = state.answers.filter((a) => a.correct).length;
  return {
    kind: meta.kind,
    ...(meta.lessonId ? { lessonId: meta.lessonId } : {}),
    startedAt: state.startedAt,
    finishedAt: meta.now,
    answers: state.answers,
    total,
    correct,
    accuracy: total === 0 ? 0 : correct / total,
    activeMs: state.answers.reduce((s, a) => s + a.responseMs, 0),
    romajiAssist: meta.romajiAssist,
  };
}
