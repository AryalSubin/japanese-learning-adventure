import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Lesson } from '../../types/curriculum';
import type { ExerciseResult } from '../../types/exercise';
import type { RewardSummary } from '../../types/game';
import { getChapter } from '../../curriculum/registry';
import { getGrammarPoint } from '../../curriculum/grammar/points';
import { recommendedLessonIn } from '../../services/progression';
import { submitExerciseSession } from '../../services/exerciseService';
import { EXERCISE_PASS } from '../../services/exerciseEngine';
import { useUiStore } from '../../stores/uiStore';
import { useSettings } from '../../hooks/useLiveData';
import { useReading } from '../../hooks/useReading';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { Jp, JpSentence } from '../../components/japanese/Jp';
import { Icon } from '../../components/shared/Icon';
import { Loading, SpeakButton } from '../../components/shared/Bits';
import { jpReading } from '../../utils/furigana';
import { ExerciseRunner } from '../exercises/ExerciseRunner';
import { ExerciseResults } from '../exercises/ExerciseResults';
import '../exercises/exercises.css';

type Stage = 'learn' | 'practice' | 'results';

/** A grammar lesson: a short explanation with a model sentence and examples, then exercises. */
export function GrammarLesson({ lesson, completed }: { lesson: Lesson; completed: ReadonlySet<string> }) {
  const point = lesson.grammarId ? getGrammarPoint(lesson.grammarId) : undefined;
  const chapter = getChapter(lesson.chapterId);
  const navigate = useNavigate();
  const settings = useSettings();
  const { assist, knowledge } = useReading();
  const setFocusMode = useUiStore((s) => s.setFocusMode);
  const celebrate = useUiStore((s) => s.celebrate);
  const [stage, setStage] = useState<Stage>('learn');
  const [attempt, setAttempt] = useState(0);
  const [outcome, setOutcome] = useState<{ results: ExerciseResult[]; accuracy: number; passed: boolean; summary: RewardSummary } | null>(null);
  const started = useRef(Date.now());

  useEffect(() => {
    setFocusMode(stage === 'practice');
    return () => setFocusMode(false);
  }, [stage, setFocusMode]);

  const exercises = useMemo(() => point?.exercises ?? [], [point]);

  const finish = useAsyncAction(async (results: ExerciseResult[]) => {
    const out = await submitExerciseSession({
      skillKind: 'grammar',
      skillId: point!.id,
      lessonId: lesson.id,
      results,
      hardMode: settings.hardMode,
      activeMs: Date.now() - started.current,
    });
    setOutcome({ results, ...out });
    setStage('results');
    celebrate(out.summary);
  });

  if (!point) {
    return (
      <div className="page">
        <div className="empty">This grammar lesson has no content yet.</div>
      </div>
    );
  }

  const next = recommendedLessonIn(lesson.moduleId, completed);
  const nextAfterThis = next && next.id !== lesson.id ? next : undefined;
  const furigana = assist.furigana === 'none' ? 'unknown' : assist.furigana;
  const startPractice = () => {
    started.current = Date.now();
    setAttempt((a) => a + 1);
    setStage('practice');
  };

  return (
    <div className={`page lesson-page stage-${stage}`}>
      {stage !== 'results' && (
        <div className="lesson-top">
          <button
            type="button"
            className="icon-btn"
            aria-label={stage === 'learn' ? 'Back to lessons' : 'Back to the explanation'}
            onClick={() => (stage === 'learn' ? navigate('/learn?track=grammar') : setStage('learn'))}
          >
            <Icon name={stage === 'learn' ? 'arrowLeft' : 'close'} />
          </button>
          <div className="lesson-top-title">
            <span className="small text-soft">{chapter?.title}</span>
            <strong>{lesson.title}</strong>
          </div>
        </div>
      )}

      {stage === 'learn' && (
        <article className="grammar-lesson">
          <header className="panel" style={{ display: 'grid', gap: 'var(--s-3)' }}>
            <p className="chip chip-sakura" style={{ justifySelf: 'start' }}>
              Grammar
            </p>
            <h1 style={{ margin: 0 }}>{point.title}</h1>
            <p className="text-soft" style={{ margin: 0 }}>
              {point.summary}
            </p>
            <div className="grammar-pattern" lang="ja" aria-label={`Pattern: ${point.pattern}`}>
              {point.pattern}
            </div>
          </header>

          <section className="panel" aria-labelledby="g-how" style={{ display: 'grid', gap: 'var(--s-3)' }}>
            <h2 id="g-how" style={{ margin: 0 }}>
              How it works
            </h2>
            {point.explanation.map((p, i) => (
              <p key={i} style={{ margin: 0 }}>
                {p}
              </p>
            ))}
          </section>

          <section className="panel" aria-labelledby="g-parts" style={{ display: 'grid', gap: 'var(--s-4)' }}>
            <h2 id="g-parts" style={{ margin: 0 }}>
              Piece by piece
            </h2>
            <div className="row" style={{ justifyContent: 'center' }}>
              <JpSentence text={point.breakdown.ja} en={point.breakdown.en} romaji={assist.romaji === 'hide' ? 'tap' : assist.romaji} translation="show" furigana={furigana} knownKanji={knowledge.kanji} spaced size="lg" />
              <SpeakButton text={jpReading(point.breakdown.ja)} label="Play the model sentence" />
            </div>
            <ol className="grammar-breakdown" aria-label="Sentence parts">
              {point.breakdown.parts.map((part, i) => (
                <li key={i} className="grammar-part" style={{ listStyle: 'none' }}>
                  <span className="jp" lang="ja">
                    <Jp text={part.jp} furigana="all" spaced={false} />
                  </span>
                  <small>{part.role}</small>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="g-ex" style={{ display: 'grid', gap: 'var(--s-3)' }}>
            <h2 id="g-ex" style={{ margin: 0 }}>
              Examples
            </h2>
            <ul className="grammar-examples">
              {point.examples.map((ex, i) => (
                <li key={i}>
                  <div style={{ display: 'grid', gap: 'var(--s-1)' }}>
                    <JpSentence text={ex.ja} en={ex.en} romaji={assist.romaji === 'hide' ? 'tap' : assist.romaji} translation={assist.translation === 'show' ? 'show' : 'tap'} furigana={furigana} knownKanji={knowledge.kanji} spaced={assist.spaced} />
                    {ex.note && <span className="small text-soft">{ex.note}</span>}
                  </div>
                  <SpeakButton text={jpReading(ex.ja)} size="sm" label={`Play: ${ex.en}`} />
                </li>
              ))}
            </ul>
          </section>

          {point.tips?.map((t, i) => (
            <p key={i} className="grammar-tip small">
              <Icon name="bulb" size={14} /> {t}
            </p>
          ))}

          <div className="row">
            <button type="button" className="btn btn-primary btn-lg" onClick={startPractice}>
              <Icon name="play" size={18} /> Practise now ({exercises.length})
            </button>
            {completed.has(lesson.id) && <span className="chip chip-matcha">Completed</span>}
          </div>
          <p className="small text-soft">
            Score {Math.round(EXERCISE_PASS * 100)}% to complete the lesson. Every answer is explained.
            {settings.hardMode && ' Hard Mode is on: no hints, furigana or translations until you answer.'}
          </p>
        </article>
      )}

      {stage === 'practice' && <ExerciseRunner key={attempt} exercises={exercises} title={point.title} onFinish={(r) => void finish.run(r)} />}
      {stage === 'practice' && finish.pending && <Loading label="Saving your results…" />}

      {stage === 'results' && outcome && (
        <ExerciseResults
          title={point.title}
          exercises={exercises}
          results={outcome.results}
          accuracy={outcome.accuracy}
          passed={outcome.passed}
          summary={outcome.summary}
        >
          {outcome.passed ? (
            nextAfterThis ? (
              <Link to={`/learn/${nextAfterThis.id}`} className="btn btn-primary btn-lg">
                Next: {nextAfterThis.title} <Icon name="arrowRight" size={18} />
              </Link>
            ) : (
              <Link to="/read" className="btn btn-primary btn-lg">
                Read a conversation <Icon name="arrowRight" size={18} />
              </Link>
            )
          ) : (
            <button type="button" className="btn btn-primary btn-lg" onClick={startPractice}>
              <Icon name="replay" size={18} /> Try again
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-lg" onClick={() => setStage('learn')}>
            Read the explanation
          </button>
          <Link to="/learn?track=grammar" className="btn btn-ghost btn-lg">
            All grammar
          </Link>
        </ExerciseResults>
      )}
    </div>
  );
}
