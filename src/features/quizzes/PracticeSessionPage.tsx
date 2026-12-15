import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import type { PracticeMode, QuizResult } from '../../types/quiz';
import type { RewardSummary } from '../../types/game';
import { preparePractice, type PreparedQuiz } from '../../services/practiceService';
import { labelForKind, submitQuiz } from '../../services/learningService';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useUiStore } from '../../stores/uiStore';
import { QuizRunner } from './QuizRunner';
import { QuizResults } from './QuizResults';
import { Icon } from '../../components/shared/Icon';
import { Loading } from '../../components/shared/Bits';
import './quiz.css';

const MODES: readonly PracticeMode[] = ['recognition', 'reverse', 'mixed', 'mistakes', 'revision', 'vocabulary', 'reading', 'speed', 'perfect', 'today', 'garden', 'loanword', 'listen'];

export default function PracticeSessionPage() {
  const { mode: rawMode = '' } = useParams();
  const [params] = useSearchParams();
  const romajiFree = params.get('nohints') === '1';
  const mode = MODES.includes(rawMode as PracticeMode) ? (rawMode as PracticeMode) : null;
  const navigate = useNavigate();
  const setFocusMode = useUiStore((s) => s.setFocusMode);
  const celebrate = useUiStore((s) => s.celebrate);
  const toast = useUiStore((s) => s.toast);

  const [quiz, setQuiz] = useState<PreparedQuiz | null>(null);
  const [run, setRun] = useState(0);
  const [outcome, setOutcome] = useState<{ result: QuizResult; summary: RewardSummary } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mode) return;
    let cancelled = false;
    setQuiz(null);
    setOutcome(null);
    preparePractice(mode, { romajiFree })
      .then((q) => !cancelled && setQuiz(q))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : 'Could not prepare this session.'));
    return () => {
      cancelled = true;
    };
  }, [mode, romajiFree, run]);

  const active = Boolean(quiz && !quiz.unavailable && !outcome);
  useEffect(() => {
    setFocusMode(active);
  }, [active, setFocusMode]);
  useEffect(() => () => setFocusMode(false), [setFocusMode]);

  const finish = useAsyncAction(
    useCallback(
      async (result: QuizResult) => {
        const submission = await submitQuiz(result);
        setOutcome({ result, summary: submission.summary });
        celebrate(submission.summary);
      },
      [celebrate],
    ),
  );

  if (!mode) {
    return (
      <div className="page">
        <div className="empty">
          <strong style={{ color: 'var(--text)' }}>Unknown practice mode.</strong>
          <Link to="/practice" className="btn btn-primary">
            Choose a practice mode
          </Link>
        </div>
      </div>
    );
  }
  const title = labelForKind(mode) + (romajiFree ? ' (romaji-free)' : '');
  if (error) {
    return (
      <div className="page">
        <div className="empty">
          <strong style={{ color: 'var(--text)' }}>{error}</strong>
          <Link to="/practice" className="btn btn-primary">
            Back to practice
          </Link>
        </div>
      </div>
    );
  }
  if (!quiz) return <Loading label="Preparing your questions…" />;

  if (quiz.unavailable) {
    return (
      <div className="page">
        <div className="empty">
          <strong style={{ color: 'var(--text)' }}>{title}</strong>
          <p>{quiz.unavailable}</p>
          <div className="row">
            <Link to="/practice" className="btn btn-primary">
              Other practice
            </Link>
            <Link to="/learn" className="btn btn-ghost">
              Lessons
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (outcome) {
    const r = outcome.result;
    const challengeLine =
      mode === 'speed'
        ? `${r.correct} correct in 60 seconds.`
        : mode === 'perfect'
          ? `${r.answers.findIndex((a) => !a.correct) === -1 ? r.correct : r.answers.findIndex((a) => !a.correct)} in a row.`
          : undefined;
    return (
      <div className="page">
        <QuizResults result={r} summary={outcome.summary} title={title}>
          {challengeLine && <p className="notice">{challengeLine}</p>}
          <div className="row">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => setRun((n) => n + 1)}>
              <Icon name="replay" size={18} /> Go again
            </button>
            <Link to="/practice" className="btn btn-ghost btn-lg">
              Other practice
            </Link>
          </div>
        </QuizResults>
      </div>
    );
  }

  return (
    <div className="page">
      <QuizRunner
        key={run}
        questions={quiz.questions}
        kind={mode}
        romajiAssist={quiz.romajiAssist}
        {...(quiz.timeLimitMs ? { timeLimitMs: quiz.timeLimitMs } : {})}
        {...(quiz.stopOnMistake ? { stopOnMistake: true } : {})}
        onFinish={(r) => void finish.run(r)}
        onQuit={() => {
          toast('Session ended. Answers from an unfinished session are not saved.');
          navigate('/practice');
        }}
      />
      {finish.pending && <Loading label="Saving…" />}
    </div>
  );
}
