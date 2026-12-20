import { blur } from '../../motion/gsap';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ChoiceExercise, Exercise, ExerciseAnswer, ExerciseResult, MatchExercise, MistakeExercise, OrderExercise } from '../../types/exercise';
import { gradeExercise, scrambledOrder, correctedSentence } from '../../services/exerciseEngine';
import { Jp, JpSentence, type FuriganaMode } from '../../components/japanese/Jp';
import { Icon } from '../../components/shared/Icon';
import { ProgressBar, SpeakButton } from '../../components/shared/Bits';
import { useReading } from '../../hooks/useReading';
import { useSettings } from '../../hooks/useLiveData';
import { audioService } from '../../services/audioService';
import { jpPlain, jpReading, parseJp } from '../../utils/furigana';
import { shuffle } from '../../utils/random';
import { usePet } from '../pets/usePet';
import { PetCorner } from '../pets/PetCorner';
import '../quizzes/quiz.css';
import './exercises.css';
import { usePageRevealed } from '../../motion/InkCurtain';

const SKILL_LABEL: Record<Exercise['skill'], string> = {
  meaning: 'Meaning',
  reply: 'Choose the reply',
  particle: 'Particle',
  word: 'Missing word',
  order: 'Word order',
  mistake: 'Find the mistake',
  comprehension: 'Comprehension',
  continue: 'Continue the conversation',
  match: 'Match',
  mixed: 'Challenge',
};

export interface DisplayAid {
  furigana: FuriganaMode;
  romaji: 'show' | 'tap' | 'hide';
  translation: boolean;
  spaced: boolean;
  knownKanji: ReadonlySet<string>;
}

/** Display aids for exercises: the learner's stage and settings, with Hard Mode hiding everything until answered. */
export function useExerciseAid(): { before: DisplayAid; after: DisplayAid; hardMode: boolean } {
  const { assist, knowledge } = useReading();
  const settings = useSettings();
  const hard = settings.hardMode;
  const before: DisplayAid = hard
    ? { furigana: 'none', romaji: 'hide', translation: false, spaced: false, knownKanji: knowledge.kanji }
    : { furigana: assist.furigana, romaji: assist.romaji, translation: assist.translation === 'show', spaced: assist.spaced, knownKanji: knowledge.kanji };
  // After answering, everything can be revealed on request.
  const after: DisplayAid = { furigana: assist.furigana === 'none' || hard ? 'unknown' : assist.furigana, romaji: 'tap', translation: true, spaced: assist.spaced, knownKanji: knowledge.kanji };
  return { before, after, hardMode: hard };
}

interface Props {
  exercises: readonly Exercise[];
  onFinish: (results: ExerciseResult[]) => void;
  /** Speaker names → display labels (conversations). */
  speakerLabel?: (speaker: string) => string;
  title?: string;
}

/** Runs a list of exercises one at a time with immediate, explained feedback. */
export function ExerciseRunner({ exercises, onFinish, speakerLabel, title }: Props) {
  // Held until the page is out from under the ink.
  const revealed = usePageRevealed();
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const ex = exercises[index];
  const pet = usePet();
  const done = useRef(false);

  const submit = (r: ExerciseResult) => {
    setResults((list) => [...list, r]);
    audioService.play(r.correct ? 'correct' : 'incorrect');
    pet.reactTo(r.correct ? 'correct' : 'incorrect');
  };
  const next = () => {
    if (index + 1 >= exercises.length) {
      if (!done.current) {
        done.current = true;
        onFinish(results);
      }
    } else setIndex((i) => i + 1);
  };
  if (!ex) return null;
  const answered = results.length > index;

  return (
    <div className="ex-runner">
      <div className="quiz-top">
        <div style={{ flex: 1 }}>
          <ProgressBar value={index + (answered ? 1 : 0)} max={exercises.length} label={title ?? 'Exercise progress'} />
        </div>
        <span className="quiz-counter">
          {index + 1} / {exercises.length}
        </span>
      </div>
      <AnimatePresence mode="wait">
        <motion.section
          key={ex.id}
          className="ex-card"
          initial={{ opacity: 0, y: 10 }}
          animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          exit={{ opacity: 0, y: -14, scale: 0.97, filter: blur(4), transition: { duration: 0.22, ease: [0.7, 0, 0.84, 0] } }}
          transition={{ duration: 0.2 }}
          aria-labelledby={`${ex.id}-p`}
        >
          <p className="chip">{SKILL_LABEL[ex.skill]}</p>
          <h2 id={`${ex.id}-p`} className="ex-prompt">
            {ex.prompt}
          </h2>
          {ex.kind === 'choice' && <ChoiceView ex={ex} onResult={submit} speakerLabel={speakerLabel} />}
          {ex.kind === 'order' && <OrderView ex={ex} onResult={submit} />}
          {ex.kind === 'mistake' && <MistakeView ex={ex} onResult={submit} />}
          {ex.kind === 'match' && <MatchView ex={ex} onResult={submit} />}
          {answered && (
            <div className="row ex-next">
              <button type="button" className="btn btn-primary" onClick={next} autoFocus data-hotkey="Enter ArrowRight" data-hint="Enter">
                {index + 1 >= exercises.length ? 'See results' : 'Next'} <Icon name="arrowRight" size={16} />
              </button>
            </div>
          )}
        </motion.section>
      </AnimatePresence>
      <PetCorner context="exercise" />
    </div>
  );
}

function Feedback({ correct, children }: { correct: boolean; children: React.ReactNode }) {
  return (
    <motion.div className={`feedback ${correct ? 'ok' : 'bad'}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} role="status">
      <div className="feedback-text">
        <strong className="ex-feedback-title">
          <Icon name={correct ? 'check' : 'x'} size={18} /> {correct ? 'Correct!' : 'Not quite.'}
        </strong>
        {children}
      </div>
    </motion.div>
  );
}

function ChoiceView({ ex, onResult, speakerLabel }: { ex: ChoiceExercise; onResult: (r: ExerciseResult) => void; speakerLabel?: ((s: string) => string) | undefined }) {
  const { before, after, hardMode } = useExerciseAid();
  // Stable shuffle per exercise.
  const order = useMemo(() => shuffle(ex.options.map((_, i) => i)), [ex.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState<number | null>(null);
  const [retry, setRetry] = useState<number | null>(null);
  const answered = picked !== null;
  const aid = answered ? after : before;
  const correct = picked === ex.answer;
  const finished = answered && (correct || retry !== null);

  const choose = (i: number) => {
    if (finished) return;
    if (!answered) {
      setPicked(i);
      const r = gradeExercise(ex, { kind: 'choice', choice: i } satisfies ExerciseAnswer);
      onResult(r);
    } else if (retry === null && !correct) {
      setRetry(i);
      audioService.play(i === ex.answer ? 'correct' : 'incorrect');
    }
  };
  const [retrying, setRetrying] = useState(false);

  return (
    <div className="ex-body">
      {ex.jp && (
        <div className="ex-sentence">
          {ex.speaker && <span className="ex-speaker">{speakerLabel ? speakerLabel(ex.speaker) : ex.speaker}</span>}
          <JpSentence text={ex.jp} romaji={aid.romaji} translation="after" answered={false} furigana={aid.furigana} knownKanji={aid.knownKanji} spaced={aid.spaced} size="lg" />
          <SpeakButton text={jpReading(ex.jp).replace(/＿/g, '')} size="sm" label="Play the sentence" />
        </div>
      )}
      {ex.en && (!hardMode || answered) && (
        <p className="ex-en">
          <span className="small text-faint">Meaning: </span>
          {ex.en}
        </p>
      )}
      <div className={`ex-options ${ex.optionsJa ? 'is-ja' : ''}`} role="group" aria-label="Answers">
        {order.map((i, n) => {
          const opt = ex.options[i]!;
          const isAnswer = i === ex.answer;
          const isPicked = i === picked || i === retry;
          const status = finished ? (isAnswer ? 'correct' : isPicked ? 'wrong' : 'dim') : answered && i === picked ? 'wrong' : '';
          const canClick = !finished && (!answered || (retrying && i !== picked));
          return (
            <button
              key={i}
              type="button"
              className={`choice ${status}`}
              data-hotkey={String(n + 1)}
              onClick={() => choose(i)}
              disabled={!canClick}
              aria-label={`${n + 1}: ${ex.optionsJa ? jpPlain(opt.text) : opt.text}${status === 'correct' ? ' (correct answer)' : status === 'wrong' ? ' (your answer, incorrect)' : ''}`}
            >
              <span className="choice-key" aria-hidden="true">{n + 1}</span>
              {ex.optionsJa ? <Jp text={opt.text} furigana={aid.furigana} knownKanji={aid.knownKanji} spaced={aid.spaced} /> : <span>{opt.text}</span>}
              {status === 'correct' && <Icon name="check" className="choice-mark" />}
              {status === 'wrong' && <Icon name="x" className="choice-mark" />}
            </button>
          );
        })}
      </div>
      {answered && !correct && retry === null && !retrying && (
        <div className="row">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRetrying(true)}>
            <Icon name="replay" size={14} /> Try again
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRetry(-1)}>
            Show the answer
          </button>
        </div>
      )}
      {answered && retrying && retry === null && <p className="small text-soft">Pick another answer. Your first try is what counts for your score.</p>}
      {finished && (
        <Feedback correct={correct}>
          {!correct && retry !== null && retry >= 0 && <span className="small">{retry === ex.answer ? 'Got it on the second try.' : 'Still not it — here is the answer.'}</span>}
          <span className="small">{ex.explanation}</span>
          {ex.options.some((o, i) => i !== ex.answer && o.why) && (
            <details className="ex-why" open={!correct}>
              <summary className="small">Why not the others?</summary>
              <ul>
                {ex.options.map((o, i) =>
                  i !== ex.answer && o.why ? (
                    <li key={i} className="small">
                      {ex.optionsJa ? <Jp text={o.text} furigana="all" spaced={false} /> : <strong>{o.text}</strong>} — {o.why}
                    </li>
                  ) : null,
                )}
              </ul>
            </details>
          )}
          {ex.jp && <JpSentence text={ex.jp} en={ex.en} romaji="tap" translation="show" furigana={after.furigana} knownKanji={after.knownKanji} spaced={after.spaced} size="sm" />}
        </Feedback>
      )}
    </div>
  );
}

function OrderView({ ex, onResult }: { ex: OrderExercise; onResult: (r: ExerciseResult) => void }) {
  const { before, after, hardMode } = useExerciseAid();
  const pool = useMemo(() => scrambledOrder(ex), [ex.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [placed, setPlaced] = useState<number[]>([]);
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const aid = result ? after : before;
  const check = () => {
    const r = gradeExercise(ex, { kind: 'order', order: placed });
    setResult(r);
    onResult(r);
  };
  return (
    <div className="ex-body">
      {!hardMode || result ? (
        <p className="ex-en">
          <span className="small text-faint">Say: </span>
          {ex.en}
        </p>
      ) : (
        <p className="small text-soft">Hard Mode: build a natural sentence from the words.</p>
      )}
      <div className={`ex-answer-line ${result ? (result.correct ? 'is-right' : 'is-wrong') : ''}`} aria-label="Your sentence" aria-live="polite">
        {placed.length === 0 && <span className="small text-faint">Tap the words below in order</span>}
        {placed.map((ti, pos) => (
          <button key={`${ti}-${pos}`} type="button" className="ex-tile is-placed" disabled={!!result} onClick={() => setPlaced((p) => p.filter((_, k) => k !== pos))} aria-label={`Remove ${jpPlain(ex.tokens[ti]!)}`}>
            <Jp text={ex.tokens[ti]!} furigana={aid.furigana} knownKanji={aid.knownKanji} spaced={false} />
          </button>
        ))}
      </div>
      <div className="ex-tiles" role="group" aria-label="Words">
        {pool.map((ti) =>
          placed.includes(ti) ? (
            <span key={ti} className="ex-tile is-ghost" aria-hidden="true">
              <Jp text={ex.tokens[ti]!} furigana="none" spaced={false} />
            </span>
          ) : (
            <button key={ti} type="button" className="ex-tile" disabled={!!result} onClick={() => setPlaced((p) => [...p, ti])}>
              <Jp text={ex.tokens[ti]!} furigana={aid.furigana} knownKanji={aid.knownKanji} spaced={false} />
            </button>
          ),
        )}
      </div>
      {!result && (
        <div className="row">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPlaced([])} disabled={placed.length === 0}>
            Clear
          </button>
          <button type="button" className="btn btn-primary" data-hotkey="Enter" data-hint="Enter" onClick={check} disabled={placed.length !== ex.tokens.length}>
            Check
          </button>
        </div>
      )}
      {result && (
        <Feedback correct={result.correct}>
          <JpSentence text={ex.tokens.join(' ')} en={ex.en} romaji="tap" translation="show" furigana={after.furigana} knownKanji={after.knownKanji} spaced={after.spaced} size="sm" />
          <span className="small">{ex.explanation}</span>
        </Feedback>
      )}
    </div>
  );
}

function MistakeView({ ex, onResult }: { ex: MistakeExercise; onResult: (r: ExerciseResult) => void }) {
  const { before, after, hardMode } = useExerciseAid();
  const tokens = parseJp(ex.jp);
  const fixOrder = useMemo(() => shuffle(ex.options.map((_, i) => i)), [ex.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [tapped, setTapped] = useState<number | null>(null);
  const [fix, setFix] = useState<number | null>(null);
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const aid = result ? after : before;
  const check = () => {
    if (tapped === null) return;
    const r = gradeExercise(ex, { kind: 'mistake', tapped, fix });
    setResult(r);
    onResult(r);
  };
  useEffect(() => setFix(null), [tapped]);

  return (
    <div className="ex-body">
      {(!hardMode || result) && (
        <p className="ex-en">
          <span className="small text-faint">Meant to say: </span>
          {ex.en}
        </p>
      )}
      <p className="small text-soft">{tapped === null ? 'Tap the word that is wrong.' : result ? '' : 'Now choose the correction.'}</p>
      <div className="ex-sentence ex-mistake">
        <Jp
          text={ex.jp}
          furigana={aid.furigana}
          knownKanji={aid.knownKanji}
          spaced
          {...(result
            ? {
                decorate: (_t, i, node) =>
                  i === ex.wrongIndex ? (
                    <span className="jp-mark-wrong" title="The mistake">{node}</span>
                  ) : i === tapped ? (
                    <span className="jp-mark-picked">{node}</span>
                  ) : (
                    node
                  ),
              }
            : {
                onToken: (_t, i) => setTapped(i),
                tokenLabel: (t, i) => `${t.surface}${i === tapped ? ' (selected)' : ''}`,
                decorate: (_t, i, node) => (i === tapped ? <span className="jp-mark-picked">{node}</span> : node),
              })}
        />
      </div>
      {tapped !== null && !result && (
        <div className="ex-options is-ja" role="group" aria-label="Corrections">
          {fixOrder.map((i) => (
            <button key={i} type="button" className={`choice ${fix === i ? 'is-picked' : ''}`} aria-pressed={fix === i} onClick={() => setFix(i)} data-hotkey={String(i + 1)}>
              {ex.options[i] ? <Jp text={ex.options[i]!} furigana={aid.furigana} knownKanji={aid.knownKanji} spaced={false} /> : <span>Remove the word</span>}
            </button>
          ))}
        </div>
      )}
      {!result && (
        <div className="row">
          <button type="button" className="btn btn-primary" data-hotkey="Enter" data-hint="Enter" onClick={check} disabled={tapped === null || fix === null}>
            Check
          </button>
        </div>
      )}
      {result && (
        <Feedback correct={result.correct}>
          {!result.correct && tapped !== ex.wrongIndex && (
            <span className="small">
              The mistake was <strong lang="ja">{tokens[ex.wrongIndex]?.surface}</strong> (marked with a wavy line).
            </span>
          )}
          <span className="small">
            Correct: <span lang="ja" className="kana">{correctedSentence(ex)}</span>
          </span>
          <span className="small">{ex.explanation}</span>
        </Feedback>
      )}
    </div>
  );
}

function MatchView({ ex, onResult }: { ex: MatchExercise; onResult: (r: ExerciseResult) => void }) {
  const { before, after } = useExerciseAid();
  const right = useMemo(() => shuffle(ex.pairs.map((_, i) => i)), [ex.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [selected, setSelected] = useState<number | null>(null);
  const [mapping, setMapping] = useState<(number | undefined)[]>(() => ex.pairs.map(() => undefined));
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const aid = result ? after : before;
  const complete = mapping.every((m) => m !== undefined);
  const pickRight = (ri: number) => {
    if (selected === null || result) return;
    setMapping((m) => m.map((v, i) => (i === selected ? ri : v === ri ? undefined : v)));
    setSelected(null);
  };
  const check = () => {
    const r = gradeExercise(ex, { kind: 'match', mapping: mapping.map((m) => m ?? -1) });
    setResult(r);
    onResult(r);
  };
  return (
    <div className="ex-body">
      <div className="ex-match">
        <div className="ex-match-col" role="group" aria-label="Japanese">
          {ex.pairs.map((p, i) => {
            const status = result ? (mapping[i] === i ? 'correct' : 'wrong') : '';
            return (
              <button
                key={i}
                type="button"
                className={`choice ${selected === i ? 'is-picked' : ''} ${status}`}
                aria-pressed={selected === i}
                disabled={!!result}
                onClick={() => setSelected(i)}
              >
                <Jp text={p.jp} furigana={aid.furigana} knownKanji={aid.knownKanji} spaced={aid.spaced} />
                {mapping[i] !== undefined && <span className="ex-pair-tag">{String.fromCharCode(65 + right.indexOf(mapping[i]!))}</span>}
                {status === 'correct' && <Icon name="check" className="choice-mark" />}
                {status === 'wrong' && <Icon name="x" className="choice-mark" />}
              </button>
            );
          })}
        </div>
        <div className="ex-match-col" role="group" aria-label="Meanings">
          {right.map((ri, n) => (
            <button key={ri} type="button" className={`choice ${mapping.includes(ri) ? 'is-used' : ''}`} disabled={!!result || selected === null} onClick={() => pickRight(ri)}>
              <span className="ex-pair-tag">{String.fromCharCode(65 + n)}</span>
              <span>{ex.pairs[ri]!.en}</span>
            </button>
          ))}
        </div>
      </div>
      {!result && (
        <div className="row">
          <span className="small text-soft">Tap a Japanese line, then its meaning.</span>
          <button type="button" className="btn btn-primary" data-hotkey="Enter" data-hint="Enter" onClick={check} disabled={!complete}>
            Check
          </button>
        </div>
      )}
      {result && (
        <Feedback correct={result.correct}>
          <ul className="ex-match-answers">
            {ex.pairs.map((p, i) => (
              <li key={i} className="small">
                <Icon name={mapping[i] === i ? 'check' : 'x'} size={14} /> <Jp text={p.jp} furigana="all" spaced={false} /> = {p.en}
              </li>
            ))}
          </ul>
          {ex.explanation && <span className="small">{ex.explanation}</span>}
        </Feedback>
      )}
    </div>
  );
}
