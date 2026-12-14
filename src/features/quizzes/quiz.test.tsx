import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { initQuizSession, quizReducer, toQuizResult, MAX_COUNTED_RESPONSE_MS } from './quizSession';
import { QuizRunner } from './QuizRunner';
import { RomajiText } from '../../components/shared/Bits';
import type { QuizQuestion, QuizResult } from '../../types/quiz';
import { resetTestDatabase } from '../../test/helpers';

const q = (id: string, itemId: string, prompt: string, labels: [string, string][], correctIndex: number): QuizQuestion => ({
  id,
  type: 'kana-to-romaji',
  itemId,
  prompt,
  choices: labels.map(([itemId, label]) => ({ itemId, label })),
  correctIndex,
});

const QUESTIONS: QuizQuestion[] = [
  q('q1', 'hira-a', 'あ', [['hira-a', 'a'], ['hira-i', 'i'], ['hira-u', 'u']], 0),
  q('q2', 'hira-i', 'い', [['hira-a', 'a'], ['hira-i', 'i'], ['hira-u', 'u']], 1),
];

describe('quiz session reducer', () => {
  it('records answers, ignores double answers and finishes after the last question', () => {
    let s = initQuizSession(QUESTIONS, 0);
    s = quizReducer(s, { type: 'answer', choice: 0, now: 1200 });
    const afterFirst = s;
    s = quizReducer(s, { type: 'answer', choice: 1, now: 1300 }); // double click ignored
    expect(s).toBe(afterFirst);
    expect(s.answers).toHaveLength(1);
    expect(s.answers[0]).toMatchObject({ correct: true, responseMs: 1200, chosenItemId: 'hira-a' });

    s = quizReducer(s, { type: 'next', now: 2000 });
    s = quizReducer(s, { type: 'answer', choice: 2, now: 2000 + 120_000 });
    expect(s.answers[1]).toMatchObject({ correct: false, responseMs: MAX_COUNTED_RESPONSE_MS });
    s = quizReducer(s, { type: 'next', now: 0 });
    expect(s.phase).toBe('done');

    const result = toQuizResult(s, { kind: 'lesson', lessonId: 'h1-vowels', romajiAssist: 'full', now: 5 });
    expect(result).toMatchObject({ total: 2, correct: 1, accuracy: 0.5, lessonId: 'h1-vowels' });
  });

  it('rejects out-of-range choices and records hint usage', () => {
    let s = initQuizSession(QUESTIONS, 0);
    expect(quizReducer(s, { type: 'answer', choice: 9, now: 1 })).toBe(s);
    s = quizReducer(s, { type: 'show-hint' });
    s = quizReducer(s, { type: 'answer', choice: 0, now: 1 });
    expect(s.answers[0]!.usedHint).toBe(true);
  });

  it('an empty quiz starts finished', () => {
    expect(initQuizSession([], 0).phase).toBe('done');
  });
});

describe('<QuizRunner>', () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it('gives feedback, explains mistakes and reports the result once', async () => {
    const onFinish = vi.fn<(r: QuizResult) => void>();
    render(<QuizRunner questions={QUESTIONS} kind="lesson" lessonId="h1-vowels" romajiAssist="full" onFinish={onFinish} />);

    expect(screen.getByText('あ')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '1: a' }));
    expect(await screen.findByText('Correct!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('い')).toBeInTheDocument();
    // Keyboard shortcut: "3" picks the third choice (wrong).
    act(() => {
      fireEvent.keyDown(window, { key: '3' });
    });
    expect(await screen.findByText('The answer is i.')).toBeInTheDocument();
    expect(screen.getByText(/You picked/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'See results' }));

    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ total: 2, correct: 1, kind: 'lesson' });
  });

  it('disables answer buttons while showing feedback', async () => {
    render(<QuizRunner questions={QUESTIONS} kind="mixed" romajiAssist="full" onFinish={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: '2: i' }));
    await screen.findByText(/The answer is a/);
    for (const b of screen.getAllByRole('button', { name: /^\d: / })) expect(b).toBeDisabled();
  });
});

describe('<RomajiText>', () => {
  it('keeps romaji one tap away when hidden', () => {
    render(<RomajiText romaji="ka" assist="none" />);
    expect(screen.queryByText('ka')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show romaji' }));
    expect(screen.getByText('ka')).toBeInTheDocument();
  });
});
