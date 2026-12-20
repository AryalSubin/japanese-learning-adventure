import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { getChapter, getLesson, getModuleForLesson, lessonItems, newlyReadableWords } from '../../curriculum/registry';
import type { KanaItem, KanjiItem, Lesson, WordItem } from '../../types/curriculum';
import type { QuizResult } from '../../types/quiz';
import type { RewardSummary } from '../../types/game';
import { markItemIntroduced, recordStudyTime, startLesson, submitQuiz, PASS_THRESHOLD } from '../../services/learningService';
import { prepareLessonQuiz, type PreparedQuiz } from '../../services/practiceService';
import { recommendedLessonIn } from '../../services/progression';
import { useCompletedLessons } from '../../hooks/useLiveData';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useUiStore } from '../../stores/uiStore';
import { QuizRunner } from '../quizzes/QuizRunner';
import { QuizResults } from '../quizzes/QuizResults';
import { KanaCard, KanjiCard, ReadWordsCard, RuleCard, WordCard, WordListCard } from './TeachCards';
import { MatchPairs } from './MatchPairs';
import { GrammarLesson } from '../grammar/GrammarLesson';
import { Icon } from '../../components/shared/Icon';
import { Loading, ProgressBar } from '../../components/shared/Bits';
import { stepTransition } from '../../components/shared/motionPresets';
import './learning.css';

type Stage = 'overview' | 'teach' | 'match' | 'quiz' | 'results';

interface Step {
  key: string;
  itemIds: string[];
  render: () => ReactNode;
}

function buildSteps(lesson: Lesson): Step[] {
  const items = lessonItems(lesson);
  if (lesson.type === 'review') return [];
  if (lesson.type === 'kana') {
    const kana = items.filter((i): i is KanaItem => i.kind === 'kana');
    const cards: Step[] = kana.map((item, index) => ({
      key: item.id,
      itemIds: [item.id],
      render: () => <KanaCard item={item} previous={kana.slice(0, index)} />,
    }));
    // Nature Method page: the words these new kana have just made readable.
    const readable = newlyReadableWords(lesson);
    if (readable.length > 0) cards.push({ key: 'read-words', itemIds: [], render: () => <ReadWordsCard words={readable} /> });
    return cards;
  }
  if (lesson.type === 'kanji') {
    return items
      .filter((i): i is KanjiItem => i.kind === 'kanji')
      .map((k) => ({ key: k.id, itemIds: [k.id], render: () => <KanjiCard item={k} /> }));
  }
  const words = items.filter((i): i is WordItem => i.kind === 'word');
  if (lesson.type === 'rule') {
    const rules = (lesson.rules ?? []).map((rule, i) => ({ key: `rule-${i}`, itemIds: [], render: () => <RuleCard rule={rule} /> }));
    return [...rules, { key: 'words', itemIds: words.map((w) => w.id), render: () => <WordListCard items={words} /> }];
  }
  return words.map((w) => ({ key: w.id, itemIds: [w.id], render: () => <WordCard item={w} /> }));
}

export default function LessonPage() {
  const { lessonId = '' } = useParams();
  const lesson = getLesson(lessonId);
  const navigate = useNavigate();
  const completed = useCompletedLessons();
  const setFocusMode = useUiStore((s) => s.setFocusMode);
  const celebrate = useUiStore((s) => s.celebrate);

  const [stage, setStage] = useState<Stage>('overview');
  const [stepIndex, setStepIndex] = useState(0);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<PreparedQuiz | null>(null);
  const [outcome, setOutcome] = useState<{ result: QuizResult; passed: boolean; summary: RewardSummary } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const studyStart = useRef<number | null>(null);

  const steps = useMemo(() => (lesson ? buildSteps(lesson) : []), [lesson]);
  const items = useMemo(() => (lesson ? lessonItems(lesson) : []), [lesson]);
  const chapter = lesson ? getChapter(lesson.chapterId) : undefined;
  const threshold = (lesson && getModuleForLesson(lesson.id)?.quiz.passThreshold) ?? PASS_THRESHOLD;

  // Reset when navigating between lessons.
  useEffect(() => {
    setStage('overview');
    setStepIndex(0);
    setQuiz(null);
    setOutcome(null);
    setBlocked(null);
    if (!lesson) return;
    startLesson(lesson.id).catch((e: unknown) => setBlocked(e instanceof Error ? e.message : 'This lesson is not available yet.'));
  }, [lesson]);

  // Hide navigation while studying or quizzing.
  useEffect(() => {
    setFocusMode(stage === 'teach' || stage === 'match' || stage === 'quiz');
  }, [stage, setFocusMode]);
  useEffect(() => () => setFocusMode(false), [setFocusMode]);

  // Mark each item as introduced when its teaching step is shown.
  useEffect(() => {
    if (stage !== 'teach') return;
    for (const id of steps[stepIndex]?.itemIds ?? []) void markItemIntroduced(id).catch(() => undefined);
  }, [stage, stepIndex, steps]);

  const beginQuiz = useAsyncAction(
    useCallback(async () => {
      if (!lesson) return;
      if (studyStart.current) {
        await recordStudyTime(`Studied: ${lesson.title}`, Date.now() - studyStart.current, items.length);
        studyStart.current = null;
      }
      const prepared = await prepareLessonQuiz(lesson.id);
      setQuiz(prepared);
      setAttempt((a) => a + 1);
      setStage('quiz');
    }, [lesson, items.length]),
  );

  const finishQuiz = useAsyncAction(
    useCallback(
      async (result: QuizResult) => {
        const submission = await submitQuiz(result);
        setOutcome({ result, passed: submission.passed, summary: submission.summary });
        setStage('results');
        celebrate(submission.summary);
      },
      [celebrate],
    ),
  );

  if (!lesson) {
    return (
      <div className="page">
        <div className="empty">
          <strong style={{ color: 'var(--text)' }}>This lesson doesn't exist.</strong>
          <Link to="/learn" className="btn btn-primary">
            See all lessons
          </Link>
        </div>
      </div>
    );
  }
  if (blocked) {
    return (
      <div className="page">
        <div className="empty">
          <strong style={{ color: 'var(--text)' }}>
            <Icon name="lock" size={18} /> {lesson.title} is still locked
          </strong>
          <p>Finish the earlier lessons first to open it.</p>
          <Link to="/learn" className="btn btn-primary">
            See all lessons
          </Link>
        </div>
      </div>
    );
  }
  if (!completed) return <Loading />;
  if (lesson.type === 'grammar') return <GrammarLesson lesson={lesson} completed={completed} />;

  const startTeaching = () => {
    studyStart.current = Date.now();
    if (steps.length === 0) void beginQuiz.run();
    else {
      setStepIndex(0);
      setStage('teach');
    }
  };
  const afterTeaching = () => {
    if ((lesson.type === 'kana' || lesson.type === 'kanji') && items.length >= 3) setStage('match');
    else void beginQuiz.run();
  };
  const next = recommendedLessonIn(lesson.moduleId, completed);
  const nextAfterThis = next && next.id !== lesson.id ? next : undefined;

  return (
    <div className={`page lesson-page stage-${stage}`}>
      {stage !== 'results' && (
        <div className="lesson-top">
          <button
            type="button"
            className="icon-btn"
            aria-label="Leave lesson"
            data-hotkey="Escape"
            onClick={() => (stage === 'overview' ? navigate('/learn') : setStage('overview'))}
          >
            <Icon name={stage === 'overview' ? 'arrowLeft' : 'close'} />
          </button>
          <div className="lesson-top-title">
            <span className="small text-soft">{chapter?.region}</span>
            <strong>{lesson.title}</strong>
          </div>
          {stage === 'teach' && (
            <div className="lesson-top-progress">
              <ProgressBar value={stepIndex + 1} max={steps.length} label="Lesson progress" />
              <span className="small text-soft">
                {stepIndex + 1}/{steps.length}
              </span>
            </div>
          )}
        </div>
      )}

      {stage === 'overview' && (
        <section className="lesson-overview panel">
          <p className="chip chip-sakura" style={{ justifySelf: 'start' }}>
            {chapter?.title}
          </p>
          <h1>{lesson.title}</h1>
          <p className="text-soft">{lesson.intro ?? lesson.summary}</p>
          {lesson.type === 'kana' || lesson.type === 'review' || lesson.type === 'kanji' ? (
            <div className="overview-kana" aria-label="Characters in this lesson">
              {items.slice(0, 24).map((i) => (
                <span key={i.id} className="kana" lang="ja">
                  {i.kana}
                </span>
              ))}
              {items.length > 24 && <span className="text-soft small">+{items.length - 24} more</span>}
            </div>
          ) : (
            <p className="small text-soft">{items.length} words and phrases</p>
          )}
          <ul className="overview-steps small text-soft">
            {steps.length > 0 && (
              <li>
                Learn{' '}
                {lesson.type === 'kana'
                  ? 'each character: sound, memory hook and strokes'
                  : lesson.type === 'kanji'
                    ? 'each kanji: meaning, readings, parts, stroke order and real words'
                    : 'the rules and words'}
              </li>
            )}
            {lesson.type === 'kana' && items.length >= 3 && <li>Match characters to their sounds</li>}
            {lesson.type === 'kanji' && <li>Match each kanji to its meaning</li>}
            <li>Finish with a short quiz. Score {Math.round(threshold * 100)}% to pass</li>
          </ul>
          <div className="row">
            <button type="button" className="btn btn-primary btn-lg" onClick={startTeaching} disabled={beginQuiz.pending} data-hotkey="Enter" data-hint="Enter">
              <Icon name="play" size={18} />
              {lesson.type === 'review' ? 'Start review quiz' : completed.has(lesson.id) ? 'Study again' : 'Begin lesson'}
            </button>
            {steps.length > 0 && completed.has(lesson.id) && (
              <button type="button" className="btn btn-secondary btn-lg" onClick={() => void beginQuiz.run()} disabled={beginQuiz.pending}>
                Go straight to the quiz
              </button>
            )}
          </div>
        </section>
      )}

      {stage === 'teach' && steps[stepIndex] && (
        <>
          <AnimatePresence mode="wait">
            <motion.div key={steps[stepIndex]!.key} variants={stepTransition} initial="initial" animate="animate" exit="exit">
              {steps[stepIndex]!.render()}
            </motion.div>
          </AnimatePresence>
          <div className="lesson-nav">
            <button type="button" className="btn btn-ghost" onClick={() => setStepIndex((i) => i - 1)} disabled={stepIndex === 0} data-hotkey="ArrowLeft" data-hint="←">
              <Icon name="arrowLeft" size={18} /> Back
            </button>
            {stepIndex < steps.length - 1 ? (
              <button type="button" className="btn btn-primary" onClick={() => setStepIndex((i) => i + 1)} data-hotkey="ArrowRight Enter" data-hint="→">
                Next <Icon name="arrowRight" size={18} />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={afterTeaching} disabled={beginQuiz.pending} data-hotkey="ArrowRight Enter" data-hint="→">
                {(lesson.type === 'kana' || lesson.type === 'kanji') && items.length >= 3 ? 'Practise matching' : 'Start the quiz'} <Icon name="arrowRight" size={18} />
              </button>
            )}
          </div>
        </>
      )}

      {stage === 'match' && <MatchPairs items={items} onDone={() => void beginQuiz.run()} />}

      {stage === 'quiz' && quiz && (
        <QuizRunner
          key={attempt}
          questions={quiz.questions}
          kind="lesson"
          lessonId={lesson.id}
          romajiAssist={quiz.romajiAssist}
          onFinish={(r) => void finishQuiz.run(r)}
          onQuit={() => setStage('overview')}
        />
      )}
      {stage === 'quiz' && finishQuiz.pending && <Loading label="Saving your results…" />}

      {stage === 'results' && outcome && (
        <QuizResults result={outcome.result} summary={outcome.summary} passed={outcome.passed} passThreshold={threshold} title={lesson.title}>
          <div className="row">
            {outcome.passed ? (
              nextAfterThis ? (
                <Link to={`/learn/${nextAfterThis.id}`} className="btn btn-primary btn-lg" data-hotkey="Enter" data-hint="Enter">
                  Next: {nextAfterThis.title} <Icon name="arrowRight" size={18} />
                </Link>
              ) : (
                <Link to="/practice" className="btn btn-primary btn-lg">
                  Go to practice
                </Link>
              )
            ) : (
              <>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => void beginQuiz.run()} disabled={beginQuiz.pending} data-hotkey="Enter" data-hint="Enter">
                  <Icon name="replay" size={18} /> Try the quiz again
                </button>
                {steps.length > 0 && (
                  <button type="button" className="btn btn-secondary btn-lg" onClick={startTeaching}>
                    Review the lesson
                  </button>
                )}
              </>
            )}
            <Link to="/learn" className="btn btn-ghost btn-lg">
              All lessons
            </Link>
          </div>
        </QuizResults>
      )}
    </div>
  );
}
