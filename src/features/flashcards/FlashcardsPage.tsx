import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import type { WordCategory } from '../../types/curriculum';
import type { ReviewGrade } from '../../types/db';
import {
  FLASHCARD_CATEGORIES,
  FLASHCARD_MODES,
  autoGrade,
  buildDeck,
  candidateItems,
  checkTypedAny,
  requeuePosition,
  summarize,
  type AnswerStyle,
  type Flashcard,
  type FlashcardMode,
} from '../../services/flashcardEngine';
import { saveFlashcardSession, type FlashcardReview } from '../../services/flashcardService';
import { useLearnerStats } from '../../hooks/useLiveData';
import type { LearnerStats } from '../../services/statsService';
import { useReading } from '../../hooks/useReading';
import { useSpeak } from '../../hooks/useSpeech';
import { useUiStore } from '../../stores/uiStore';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { audioService } from '../../services/audioService';
import { Icon } from '../../components/shared/Icon';
import { Loading, PageHeader, ProgressBar, SpeakButton } from '../../components/shared/Bits';
import { Jp, JpSentence } from '../../components/japanese/Jp';
import { shuffle } from '../../utils/random';
import { PetCorner } from '../pets/PetCorner';
import '../quizzes/quiz.css';
import './flashcards.css';

interface Setup {
  mode: FlashcardMode;
  category: WordCategory | 'all';
  style: AnswerStyle;
  size: number;
  only?: string[];
}

const SETUP_KEY = 'flashcards.setup';
const loadSetup = (): Setup => {
  try {
    const raw = localStorage.getItem(SETUP_KEY);
    if (raw) return { mode: 'jp-meaning', category: 'all', style: 'reveal', size: 15, ...(JSON.parse(raw) as Partial<Setup>), only: undefined } as Setup;
  } catch {
    /* ignore */
  }
  return { mode: 'jp-meaning', category: 'all', style: 'reveal', size: 15 };
};

export default function FlashcardsPage() {
  const stats = useLearnerStats();
  const { knowledge } = useReading();
  const [setup, setSetup] = useState<Setup>(loadSetup);
  const [deck, setDeck] = useState<Flashcard[] | null>(null);
  const [run, setRun] = useState(0);

  const studiedKanji = useMemo(
    () => new Set([...(stats?.itemStats.keys() ?? [])].filter((id) => id.startsWith('kanji-'))),
    [stats],
  );
  const start = useCallback(
    (s: Setup) => {
      if (!stats) return;
      localStorage.setItem(SETUP_KEY, JSON.stringify({ ...s, only: undefined }));
      setSetup(s);
      const cards = buildDeck({
        mode: s.mode,
        category: s.category === 'all' ? undefined : s.category,
        size: s.size,
        stats: stats.itemStats,
        now: Date.now(),
        knowledge,
        studiedKanji,
        onlyItemIds: s.only,
      });
      setDeck(cards);
      setRun((r) => r + 1);
    },
    [stats, knowledge, studiedKanji],
  );

  // /flashcards?due=1 (from the daily session) starts the due review straight away.
  const [params, setParams] = useSearchParams();
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || !stats || params.get('due') !== '1') return;
    autoStarted.current = true;
    setParams({}, { replace: true });
    start({ ...setup, mode: 'mixed', category: 'all', size: 15 });
  }, [stats, params, setParams, start, setup]);

  if (!stats) return <Loading />;
  if (deck) {
    return (
      <div className="page flashcards-page">
        <FlashcardSession
          key={run}
          deck={deck}
          style={setup.style}
          mode={setup.mode}
          onExit={() => setDeck(null)}
          onRestart={(ids) => start({ ...setup, only: ids })}
          onNewDeck={() => start({ ...setup, only: undefined })}
        />
      </div>
    );
  }

  return (
    <div className="page flashcards-page">
      <PageHeader title="Flashcards" ja="たんごカード">
        Quick, repeatable review. Cards you miss come back in the same session; cards you know come back later, at growing intervals.
      </PageHeader>
      <FlashcardSetup stats={stats} setup={setup} setSetup={setSetup} onStart={start} studiedKanji={studiedKanji} />
    </div>
  );
}

function FlashcardSetup({
  stats,
  setup,
  setSetup,
  onStart,
  studiedKanji,
}: {
  stats: LearnerStats;
  setup: Setup;
  setSetup: (s: Setup) => void;
  onStart: (s: Setup) => void;
  studiedKanji: ReadonlySet<string>;
}) {
  const { knowledge } = useReading();
  const now = Date.now();
  const modeInfo = FLASHCARD_MODES.find((m) => m.id === setup.mode)!;
  const usesCategory = setup.mode !== 'kanji';
  const items = candidateItems(setup.mode, usesCategory && setup.category !== 'all' ? setup.category : undefined, knowledge, studiedKanji);
  const sum = summarize(items, stats.itemStats, now);
  const dueAll = summarize(candidateItems('mixed', undefined, knowledge, studiedKanji), stats.itemStats, now).due;

  return (
    <div className="fc-setup">
      {dueAll > 0 && (
        <button type="button" className="fc-due panel" onClick={() => onStart({ ...setup, mode: 'mixed', category: 'all', size: Math.min(30, Math.max(10, dueAll)) })}>
          <Icon name="replay" size={22} />
          <span>
            <strong>{dueAll} cards due for review</strong>
            <span className="small text-soft">Mixed review, due cards first</span>
          </span>
          <Icon name="arrowRight" size={18} />
        </button>
      )}

      <section aria-labelledby="fc-mode-h">
        <h2 id="fc-mode-h" className="fc-h">1. Choose a mode</h2>
        <div className="fc-modes">
          {FLASHCARD_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`fc-mode ${setup.mode === m.id ? 'is-on' : ''}`}
              aria-pressed={setup.mode === m.id}
              onClick={() => setSetup({ ...setup, mode: m.id, style: m.styles.includes(setup.style) ? setup.style : m.styles[0]! })}
            >
              <span className="fc-mode-ja" lang="ja" aria-hidden="true">{m.ja}</span>
              <strong>{m.title}</strong>
              <span className="small text-soft">{m.description}</span>
            </button>
          ))}
        </div>
      </section>

      {usesCategory && (
        <section aria-labelledby="fc-cat-h">
          <h2 id="fc-cat-h" className="fc-h">2. Pick a topic</h2>
          <div className="fc-cats" role="group" aria-label="Topics">
            <button type="button" className={`fc-cat ${setup.category === 'all' ? 'is-on' : ''}`} aria-pressed={setup.category === 'all'} onClick={() => setSetup({ ...setup, category: 'all' })}>
              All topics
            </button>
            {FLASHCARD_CATEGORIES.map((c) => {
              const n = candidateItems(setup.mode, c.id, knowledge, studiedKanji).length;
              if (n === 0) return null;
              return (
                <button key={c.id} type="button" className={`fc-cat ${setup.category === c.id ? 'is-on' : ''}`} aria-pressed={setup.category === c.id} onClick={() => setSetup({ ...setup, category: c.id })}>
                  <span lang="ja" className="fc-cat-ja" aria-hidden="true">{c.ja}</span> {c.title} <span className="text-faint small">{n}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section aria-labelledby="fc-style-h" className="fc-style-row">
        <div>
          <h2 id="fc-style-h" className="fc-h">{usesCategory ? '3.' : '2.'} How to answer</h2>
          <div className="segmented" role="group" aria-label="Answer style">
            {modeInfo.styles.map((s) => (
              <button key={s} type="button" aria-pressed={setup.style === s} onClick={() => setSetup({ ...setup, style: s })}>
                {s === 'reveal' ? 'Flip & self-check' : s === 'choose' ? 'Choose' : 'Type'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2 className="fc-h">Cards</h2>
          <div className="segmented" role="group" aria-label="Number of cards">
            {[10, 15, 25].map((n) => (
              <button key={n} type="button" aria-pressed={setup.size === n} onClick={() => setSetup({ ...setup, size: n })}>
                {n}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="fc-summary card">
        <div className="fc-buckets" aria-label="Cards in this selection">
          <span><strong>{sum.new}</strong> new</span>
          <span><strong>{sum.learning}</strong> learning</span>
          <span><strong>{sum.reviewing}</strong> reviewing</span>
          <span><strong>{sum.mastered}</strong> mastered</span>
          <span className="chip chip-shu"><strong>{sum.due}</strong> due</span>
        </div>
        {items.length === 0 ? (
          <p className="text-soft">No cards in this topic for this mode. Pick another topic or “All topics”.</p>
        ) : (
          <button type="button" className="btn btn-primary btn-lg" onClick={() => onStart(setup)}>
            <Icon name="play" size={18} /> Start {Math.min(setup.size, items.length)} cards
          </button>
        )}
      </div>
    </div>
  );
}

interface Outcome {
  grade: ReviewGrade;
  correct: boolean;
  typed?: string;
  chosen?: number;
}

const GRADES: { grade: ReviewGrade; label: string; hint: string; key: string }[] = [
  { grade: 'again', label: 'Still learning', hint: 'see it again soon', key: '1' },
  { grade: 'hard', label: 'Hard', hint: '~1 day', key: '2' },
  { grade: 'good', label: 'Medium', hint: '~3 days+', key: '3' },
  { grade: 'easy', label: 'Easy', hint: '~1 week+', key: '4' },
];

function FlashcardSession({
  deck,
  style,
  mode,
  onExit,
  onRestart,
  onNewDeck,
}: {
  deck: Flashcard[];
  style: AnswerStyle;
  mode: FlashcardMode;
  onExit: () => void;
  onRestart: (ids: string[]) => void;
  onNewDeck: () => void;
}) {
  const [queue, setQueue] = useState<Flashcard[]>(deck);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [nudge, setNudge] = useState(0);
  const [outcomes, setOutcomes] = useState<Map<string, Outcome>>(new Map());
  const [reviews, setReviews] = useState<FlashcardReview[]>([]);
  const [hinted, setHinted] = useState(false);
  const [typed, setTyped] = useState('');
  const [done, setDone] = useState(false);
  const shownAt = useRef(Date.now());
  const startedAt = useRef(Date.now());
  const speak = useSpeak();
  const celebrate = useUiStore((s) => s.celebrate);
  const react = useUiStore((s) => s.react);
  const { assist, knowledge } = useReading();
  const card = queue[index];
  const outcome = card ? outcomes.get(card.id) : undefined;
  const answered = outcome !== undefined;

  useEffect(() => {
    shownAt.current = Date.now();
    setHinted(false);
    setTyped('');
    // A card you go back to stays answered and shows its back.
    const seen = card ? outcomes.has(card.id) : false;
    setRevealed(seen);
    setFlipped(seen);
    if (card?.front.kind === 'audio' && !seen) void speak(card.speech);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.id]);

  const save = useAsyncAction(
    useCallback(
      async (list: FlashcardReview[]) => {
        if (list.length === 0) return;
        const summary = await saveFlashcardSession(list, mode, Math.min(Date.now() - startedAt.current, list.length * 60_000));
        celebrate(summary);
      },
      [mode, celebrate],
    ),
  );

  const record = (grade: ReviewGrade, correct: boolean, extra: Partial<Outcome> = {}) => {
    if (!card || answered) return;
    const review: FlashcardReview = { itemId: card.itemId, grade, mode: card.mode, responseMs: Date.now() - shownAt.current, at: Date.now() };
    setReviews((r) => [...r, review]);
    setOutcomes((m) => new Map(m).set(card.id, { grade, correct, ...extra }));
    setRevealed(true);
    setFlipped(true);
    audioService.play(correct ? 'correct' : 'incorrect');
    react(correct ? 'happy' : 'sad', null, 1200);
    if (grade === 'again') {
      // Bring the card back a few cards later, as a fresh copy.
      setQueue((q) => {
        const copy = { ...card, id: `${card.id}-r${q.length}` };
        const pos = requeuePosition(index, q.length);
        return [...q.slice(0, pos), copy, ...q.slice(pos)];
      });
    }
  };

  const regrade = (grade: ReviewGrade) => {
    // Self-correction after an automatic grade (e.g. "I guessed").
    if (!card || !outcome || outcome.grade === grade) return;
    setReviews((r) => [...r.slice(0, -1), { ...r[r.length - 1]!, grade }]);
    setOutcomes((m) => new Map(m).set(card.id, { ...outcome, grade }));
    if (grade === 'again') {
      setQueue((q) => {
        const copy = { ...card, id: `${card.id}-r${q.length}` };
        const pos = requeuePosition(index, q.length);
        return [...q.slice(0, pos), copy, ...q.slice(pos)];
      });
    }
  };

  /** Turns the card over. Before answering, only self-check cards can be turned. */
  const flip = () => {
    if (!card) return;
    if (style === 'reveal' || answered) {
      setFlipped((f) => !f);
      setRevealed(true);
    } else setNudge((n) => n + 1);
  };

  const next = () => {
    if (index + 1 >= queue.length) {
      setDone(true);
      void save.run(reviews);
    } else setIndex((i) => i + 1);
  };

  const finishEarly = () => {
    if (reviews.length === 0) return onExit();
    setDone(true);
    void save.run(reviews);
  };

  // Keyboard: Space or F flips; Enter or → continues once answered; ← goes back; 1–4 grade or choose.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done || !card) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ' || e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        flip();
      } else if ((e.key === 'Enter' || e.key === 'ArrowRight') && answered) {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft' && index > 0) {
        setIndex((i) => i - 1);
      } else if (/^[1-4]$/.test(e.key)) {
        const n = Number(e.key) - 1;
        if (style === 'reveal' && revealed && !answered) record(GRADES[n]!.grade, n > 0);
        else if (style === 'choose' && !answered && n < card.choices.length) choose(n);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const choose = (i: number) => {
    if (!card) return;
    const correct = i === card.correctIndex;
    record(autoGrade(correct, Date.now() - shownAt.current, hinted), correct, { chosen: i });
  };
  const checkTypedAnswer = () => {
    if (!card || !typed.trim()) return;
    const correct = checkTypedAny(card, typed);
    record(autoGrade(correct, Date.now() - shownAt.current, hinted), correct, { typed });
  };

  if (done) {
    const missedIds = [...new Set(reviews.filter((r) => r.grade === 'again').map((r) => r.itemId))];
    const uniqueItems = new Set(reviews.map((r) => r.itemId)).size;
    const known = uniqueItems - missedIds.length;
    return (
      <section className="fc-done panel" aria-labelledby="fc-done-h">
        <h1 id="fc-done-h">Session complete</h1>
        <p className="fc-done-score">
          <strong>{known}</strong> of {uniqueItems} cards known first time
        </p>
        <ProgressBar value={known} max={Math.max(1, uniqueItems)} label="Known first time" />
        {missedIds.length > 0 && <p className="text-soft">The {missedIds.length} card{missedIds.length === 1 ? '' : 's'} you missed are scheduled to come back soon.</p>}
        {save.pending && <p className="small text-soft">Saving…</p>}
        <div className="row">
          {missedIds.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={() => onRestart(missedIds)}>
              <Icon name="replay" size={18} /> Review missed ({missedIds.length})
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={() => onRestart([...new Set(deck.map((c) => c.itemId))])}>
            Restart this deck
          </button>
          <button type="button" className="btn btn-secondary" onClick={onNewDeck}>
            New deck
          </button>
          <button type="button" className="btn btn-ghost" onClick={onExit}>
            Back to flashcards
          </button>
        </div>
      </section>
    );
  }
  if (!card) return null;

  const jpFront = card.front.kind === 'jp';
  const furigana = assist.furigana === 'none' ? 'none' : 'all';

  return (
    <div className="fc-session">
      <div className="quiz-top">
        <button type="button" className="icon-btn" onClick={finishEarly} aria-label="End session">
          <Icon name="close" />
        </button>
        <div style={{ flex: 1 }}>
          <ProgressBar value={index} max={queue.length} label="Session progress" />
        </div>
        <span className="quiz-counter">
          {index + 1} / {queue.length}
        </span>
        <button
          type="button"
          className="icon-btn"
          aria-label="Shuffle remaining cards"
          title="Shuffle remaining cards"
          onClick={() => setQueue((q) => [...q.slice(0, index + 1), ...shuffle(q.slice(index + 1))])}
          disabled={index + 1 >= queue.length}
        >
          <Icon name="shuffle" size={18} />
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={card.id}
          className={`fc-stage ${queue.length - index > 1 ? 'has-stack' : ''}`}
          initial={{ opacity: 0, x: 40, rotate: 2 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          exit={{ opacity: 0, x: -60, rotate: -3 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            className={`fc-flipper ${flipped ? 'is-flipped' : ''}`}
            onClick={(e) => {
              // Taps on buttons inside the card (audio, hints) don't turn it.
              if ((e.target as HTMLElement).closest('button, a, input')) return;
              flip();
            }}
          >
            <section className={`fc-face fc-face-front fc-kind-${card.front.kind}`} aria-hidden={flipped} inert={flipped} aria-label="Front of the card">
              <header className="fc-face-head">
                <span className="fc-tag">{MODE_TAG[card.mode]}</span>
                <span className="fc-count">
                  {index + 1}
                  <span aria-hidden="true">/</span>
                  {queue.length}
                </span>
              </header>
              <p className="fc-question">{frontLabel(card)}</p>
              <motion.div key={nudge} className="fc-front" animate={nudge ? { x: [0, -8, 8, -5, 5, 0] } : {}} transition={{ duration: 0.35 }}>
                {card.front.kind === 'jp' && (
                  <span className={`fc-front-jp ${card.mode === 'kanji' ? 'is-kanji' : ''} ${card.front.text.length > 6 ? 'is-long' : ''}`} lang="ja">
                    {card.front.reading && furigana !== 'none' && card.mode !== 'kanji' ? (
                      <Jp text={`${card.front.text}|${card.front.reading}`} furigana={assist.furigana === 'unknown' ? 'unknown' : 'all'} knownKanji={knowledge.kanji} spaced={false} />
                    ) : (
                      card.front.text
                    )}
                  </span>
                )}
                {card.front.kind === 'en' && <span className="fc-front-en">{card.front.text}</span>}
                {card.front.kind === 'romaji' && <span className="fc-front-romaji romaji">{card.front.text}</span>}
                {card.front.kind === 'audio' && (
                  <span className="fc-front-audio">
                    <SpeakButton text={card.speech} label="Play the word again" />
                    <span className="small text-soft">Listen, then answer</span>
                  </span>
                )}
              </motion.div>
              <footer className="fc-face-foot">
                {jpFront && card.mode !== 'kanji' && <SpeakButton text={card.speech} size="sm" label="Play pronunciation" />}
                {jpFront && card.mode !== 'kanji' && assist.romaji !== 'hide' && !answered && (
                  hinted ? (
                    <span className="romaji fc-hint">{card.back.romaji}</span>
                  ) : (
                    <button type="button" className="romaji-reveal" onClick={() => setHinted(true)}>
                      romaji hint
                    </button>
                  )
                )}
                <span className="fc-flip-hint" aria-hidden="true">
                  {style === 'reveal' || answered ? (
                    <>
                      <Icon name="replay" size={14} /> Tap to flip
                    </>
                  ) : style === 'choose' ? (
                    'Pick an answer below'
                  ) : (
                    'Type your answer below'
                  )}
                </span>
              </footer>
            </section>

            <section className={`fc-face fc-face-back ${answered ? (outcome!.correct ? 'is-right' : 'is-wrong') : ''}`} aria-hidden={!flipped} inert={!flipped} aria-label="Back of the card">
              {revealed && <CardBackView card={card} correct={answered && style !== 'reveal' ? outcome!.correct : undefined} typed={outcome?.typed} />}
            </section>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="fc-controls">
        {style === 'reveal' && !answered && (
          revealed ? (
            <div className="fc-grades" role="group" aria-label="How well did you know it?">
              <p className="small text-soft">How well did you know it?</p>
              <div className="fc-grade-row">
                {GRADES.map((g, i) => (
                  <button key={g.grade} type="button" className={`fc-grade fc-grade-${g.grade}`} onClick={() => record(g.grade, i > 0)}>
                    <span className="fc-grade-key" aria-hidden="true">{g.key}</span>
                    <strong>{g.label}</strong>
                    <span className="small">{g.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button type="button" className="btn btn-primary btn-lg fc-flip" onClick={flip}>
              <Icon name="replay" size={18} /> Flip card
            </button>
          )
        )}

        {style === 'choose' && (
          <div className={`quiz-choices fc-choices ${card.front.kind !== 'jp' ? 'kana-choices' : ''}`} role="group" aria-label="Answers">
            {card.choices.map((c, i) => {
              const status = answered ? (i === card.correctIndex ? 'correct' : i === outcome?.chosen ? 'wrong' : 'dim') : '';
              return (
                <button
                  key={c + i}
                  type="button"
                  className={`choice ${status}`}
                  disabled={answered}
                  onClick={() => choose(i)}
                  aria-label={`${i + 1}: ${c}${status === 'correct' ? ' (correct answer)' : status === 'wrong' ? ' (your answer, incorrect)' : ''}`}
                >
                  <span className="choice-key" aria-hidden="true">{i + 1}</span>
                  <span className={card.front.kind !== 'jp' ? 'kana' : ''} lang={card.front.kind !== 'jp' ? 'ja' : undefined}>{c}</span>
                  {status === 'correct' && <Icon name="check" className="choice-mark" />}
                  {status === 'wrong' && <Icon name="x" className="choice-mark" />}
                </button>
              );
            })}
          </div>
        )}

        {style === 'type' && !answered && (
          <form
            className="fc-type"
            onSubmit={(e) => {
              e.preventDefault();
              checkTypedAnswer();
            }}
          >
            <label className="small text-soft" htmlFor={`type-${card.id}`}>
              {card.typePrompt}
            </label>
            <div className="row">
              <input
                id={`type-${card.id}`}
                className="input fc-input"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                lang={card.typeLanguage === 'ja' ? 'ja' : 'en'}
                autoFocus
              />
              <button type="submit" className="btn btn-primary" disabled={!typed.trim()}>
                Check
              </button>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" style={{ justifySelf: 'start' }} onClick={() => record('again', false, { typed: '' })}>
              I don’t know
            </button>
          </form>
        )}

        {answered && (
          <div className="fc-after">
            {style !== 'reveal' && outcome!.correct && outcome!.grade !== 'again' && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => regrade('again')}>
                I guessed — keep practising it
              </button>
            )}
            {style !== 'reveal' && outcome!.correct && outcome!.grade === 'good' && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => regrade('easy')}>
                That was easy
              </button>
            )}
            <div className="row fc-nav">
              <button type="button" className="btn btn-ghost" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
                <Icon name="arrowLeft" size={16} /> Previous
              </button>
              <button type="button" className="btn btn-secondary" onClick={flip}>
                <Icon name="replay" size={16} /> Flip
              </button>
              <button type="button" className="btn btn-primary" onClick={next} autoFocus>
                {index + 1 >= queue.length ? 'Finish' : 'Next'} <Icon name="arrowRight" size={16} />
              </button>
            </div>
          </div>
        )}
        {!answered && index > 0 && (
          <button type="button" className="btn btn-ghost btn-sm fc-prev" onClick={() => setIndex((i) => i - 1)}>
            <Icon name="arrowLeft" size={14} /> Previous card
          </button>
        )}
        <p className="fc-keys small text-faint" aria-hidden="true">
          Keys: Space flips · 1–4 answer · Enter next · ← back
        </p>
      </div>
      <PetCorner context="flashcards" />
    </div>
  );
}

const MODE_TAG: Record<Flashcard['mode'], string> = {
  'jp-meaning': 'いみ · Meaning',
  'en-jp': 'にほんご · Japanese',
  'romaji-jp': 'もじ · Spelling',
  katakana: 'カタカナ · Katakana',
  kanji: 'かんじ · Kanji',
  listening: 'きく · Listening',
};

function frontLabel(card: Flashcard): string {
  switch (card.mode) {
    case 'jp-meaning':
    case 'katakana':
      return 'What does this mean?';
    case 'en-jp':
      return 'How do you say this in Japanese?';
    case 'romaji-jp':
      return 'How is this written in Japanese?';
    case 'kanji':
      return 'What does this kanji mean, and how is it read?';
    case 'listening':
      return 'Which word do you hear?';
  }
}

function CardBackView({ card, correct, typed }: { card: Flashcard; correct: boolean | undefined; typed: string | undefined }) {
  const { assist, knowledge } = useReading();
  const b = card.back;
  const readings = card.mode === 'kanji' && b.reading ? b.reading.split('・') : [];
  return (
    <div className="fc-back" role="status">
      {correct !== undefined && (
        <p className={`fc-verdict ${correct ? 'is-right' : 'is-wrong'}`}>
          <Icon name={correct ? 'check' : 'x'} size={18} /> {correct ? 'Correct' : typed ? `Not quite — you wrote “${typed}”` : typed === '' ? 'Here is the answer' : 'Not quite'}
        </p>
      )}
      <div className="fc-back-main">
        <span className={`fc-back-jp ${card.mode === 'kanji' ? 'is-kanji' : ''}`} lang="ja">
          {b.reading && card.mode !== 'kanji' ? <Jp text={`${b.jp}|${b.reading}`} furigana="all" spaced={false} /> : b.jp}
        </span>
        <SpeakButton text={card.speech} size="sm" label="Play pronunciation" />
      </div>
      <p className="fc-back-meaning">{b.meaning}</p>
      <p className="fc-back-reading">
        {readings.length > 0 ? (
          readings.map((r) => (
            <span key={r} className="fc-reading-chip" lang="ja">
              {r}
            </span>
          ))
        ) : null}
        <span className="romaji">{b.romaji}</span>
      </p>
      {b.note && <p className="small text-soft fc-back-note">{b.note}</p>}
      {b.example && (
        <div className="fc-example">
          <JpSentence text={b.example.ja} en={b.example.en} romaji={assist.romaji === 'show' ? 'show' : 'tap'} translation="show" furigana={assist.furigana === 'none' ? 'unknown' : assist.furigana} knownKanji={knowledge.kanji} spaced={assist.spaced} size="sm" />
        </div>
      )}
    </div>
  );
}
