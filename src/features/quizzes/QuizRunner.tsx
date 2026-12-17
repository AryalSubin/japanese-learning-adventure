import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { QuizKind, QuizQuestion, QuizResult, RomajiAssist } from '../../types/quiz';
import { initQuizSession, quizReducer, toQuizResult } from './quizSession';
import { getItem } from '../../curriculum/registry';
import { useSpeak, useSpeechStatus } from '../../hooks/useSpeech';
import { useSettings, useSettingsLoaded, useActiveCompanion } from '../../hooks/useLiveData';
import { useUiStore } from '../../stores/uiStore';
import { audioService } from '../../services/audioService';
import { getCompanion } from '../../game/companions/definitions';
import { Icon } from '../../components/shared/Icon';
import { ProgressBar, SpeakButton } from '../../components/shared/Bits';
import { stepTransition } from '../../components/shared/motionPresets';
import './quiz.css';

interface Props {
  questions: QuizQuestion[];
  kind: QuizKind;
  lessonId?: string | undefined;
  romajiAssist: RomajiAssist;
  /** Timed challenge: finish when time runs out. */
  timeLimitMs?: number;
  /** Perfect-streak challenge: finish on the first mistake. */
  stopOnMistake?: boolean;
  onFinish: (result: QuizResult) => void;
  onQuit?: () => void;
}

const QUESTION_LABEL: Record<QuizQuestion['type'], string> = {
  'kana-to-romaji': 'How is this read?',
  'romaji-to-kana': 'Which character is this?',
  'word-to-meaning': 'What does this mean?',
  reading: 'How is this read?',
  'meaning-to-word': 'Which word means this?',
  decode: 'You may know this word. What is it in English?',
  listen: 'Listen: which word did you hear?',
  'kanji-meaning': 'What does this kanji mean?',
  'kanji-reading': 'Which is a reading of this kanji?',
  'meaning-kanji': 'Which kanji means this?',
};

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function QuizRunner({ questions, kind, lessonId, romajiAssist, timeLimitMs, stopOnMistake, onFinish, onQuit }: Props) {
  const [state, dispatch] = useReducer(quizReducer, questions, (q) => initQuizSession(q, Date.now()));
  const settings = useSettings();
  const loadedSettings = useSettingsLoaded();
  const speak = useSpeak();
  const speechStatus = useSpeechStatus();
  const react = useUiStore((s) => s.react);
  const companion = useActiveCompanion();
  const lines = companion ? getCompanion(companion.companionId)?.lines : undefined;
  const finished = useRef(false);
  const [remaining, setRemaining] = useState(timeLimitMs ?? 0);
  const nextRef = useRef<HTMLButtonElement>(null);

  const q = state.questions[state.index];
  const item = q ? getItem(q.itemId) : undefined;
  const lastAnswer = state.answers[state.answers.length - 1];

  // Finish exactly once.
  useEffect(() => {
    if (state.phase !== 'done' || finished.current) return;
    finished.current = true;
    if (state.answers.length === 0) {
      onQuit?.();
      return;
    }
    onFinish(toQuizResult(state, { kind, lessonId, romajiAssist, now: Date.now() }));
  }, [state, kind, lessonId, romajiAssist, onFinish, onQuit]);

  // Timer for speed challenges.
  useEffect(() => {
    if (!timeLimitMs) return;
    const endAt = Date.now() + timeLimitMs;
    const t = setInterval(() => {
      const left = Math.max(0, endAt - Date.now());
      setRemaining(left);
      if (left === 0) {
        clearInterval(t);
        dispatch({ type: 'finish' });
      }
    }, 200);
    return () => clearInterval(t);
  }, [timeLimitMs]);

  // Romaji→kana prompts can be spoken without giving the answer away; listening questions always play.
  useEffect(() => {
    // useSettings returns defaults until the saved settings load, so wait for them before playing anything.
    if (!q || !item || state.phase !== 'answering' || !loadedSettings || loadedSettings.masterMute) return;
    if (q.type === 'listen') void speak(item.speech ?? item.kana);
    else if (settings.autoPronounce && q.type === 'romaji-to-kana') void speak(item.speech ?? item.kana);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q?.id, loadedSettings === undefined]);

  const answer = useCallback(
    (choice: number) => {
      if (!q || state.phase !== 'answering') return;
      const correct = choice === q.correctIndex;
      dispatch({ type: 'answer', choice, now: Date.now(), requeue: kind !== 'lesson' && !timeLimitMs && !stopOnMistake });
      audioService.play(correct ? 'correct' : 'incorrect');
      react(correct ? 'happy' : 'sad', correct ? (pick(lines?.correct ?? []) ?? null) : (pick(lines?.incorrect ?? []) ?? null), 1600);
      if (settings.autoPronounce && item && (item.speech ?? item.kana)) void speak(item.speech ?? item.kana);
      if (!correct && stopOnMistake) setTimeout(() => dispatch({ type: 'finish' }), 1400);
      // In speed mode, keep momentum on correct answers.
      if (correct && timeLimitMs) setTimeout(() => dispatch({ type: 'next', now: Date.now() }), 450);
    },
    [q, state.phase, react, lines, settings.autoPronounce, item, speak, stopOnMistake, timeLimitMs, kind],
  );

  // Keyboard: 1–5 pick a choice, Enter/Space continues.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (state.phase === 'answering' && /^[1-6]$/.test(e.key)) answer(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer, state.phase]);

  useEffect(() => {
    if (state.phase === 'feedback') nextRef.current?.focus();
  }, [state.phase]);

  if (!q || !item) return null;
  const correctChoice = q.choices[q.correctIndex]!;
  const isJapanesePrompt = q.type !== 'romaji-to-kana' && q.type !== 'meaning-to-word' && q.type !== 'meaning-kanji';
  const japaneseChoices =
    q.type === 'romaji-to-kana' || q.type === 'meaning-to-word' || q.type === 'listen' || q.type === 'meaning-kanji' || q.type === 'kanji-reading';
  const noVoice = speechStatus === 'unsupported' || speechStatus === 'no-japanese-voice';
  const cannotHear = settings.masterMute || noVoice;
  const showHintControl = q.type === 'word-to-meaning' && q.hint;
  const progress = timeLimitMs ? 1 - remaining / timeLimitMs : state.index / state.questions.length;

  return (
    <div className="quiz">
      <div className="quiz-top">
        {onQuit && (
          <button type="button" className="icon-btn" onClick={onQuit} aria-label="Quit quiz">
            <Icon name="close" />
          </button>
        )}
        <div style={{ flex: 1 }}>
          <ProgressBar value={progress} max={1} variant={timeLimitMs ? 'shu' : undefined} label={timeLimitMs ? 'Time used' : 'Quiz progress'} />
        </div>
        <span className="quiz-counter" aria-live="off">
          {timeLimitMs ? (
            <>
              <Icon name="timer" size={16} /> {Math.ceil(remaining / 1000)}s · {state.answers.filter((a) => a.correct).length}
            </>
          ) : (
            `${state.index + 1} / ${state.questions.length}`
          )}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={q.id} className="quiz-card" variants={stepTransition} initial="initial" animate="animate" exit="exit" aria-labelledby={`${q.id}-label`}>
          <p id={`${q.id}-label`} className="quiz-label">
            {QUESTION_LABEL[q.type]}
          </p>
          {q.isRetry && <p className="chip chip-shu quiz-retry">Second chance</p>}
          {q.type === 'listen' ? (
            <div className="quiz-listen">
              <SpeakButton text={item.speech ?? item.kana} label="Play the word again" />
              {cannotHear || state.hintShown ? (
                <span className="romaji">
                  {settings.masterMute ? 'Sound is muted. ' : noVoice ? 'No Japanese voice found on this device. ' : ''}Reading: {item.romaji}
                </span>
              ) : (
                state.phase === 'answering' && (
                  <button type="button" className="romaji-reveal" onClick={() => dispatch({ type: 'show-hint' })}>
                    Can't hear it? Show the reading
                  </button>
                )
              )}
            </div>
          ) : (
            <div className={`quiz-prompt ${isJapanesePrompt ? 'kana' : 'romaji-prompt'} ${[...q.prompt].length > 4 ? 'long' : ''}`} lang={isJapanesePrompt ? 'ja' : 'en'}>
              {q.prompt}
            </div>
          )}
          {showHintControl && (
            <div className="quiz-hint">
              {romajiAssist === 'full' || state.hintShown || state.phase === 'feedback' ? (
                <span className="romaji">{q.hint}</span>
              ) : (
                <button type="button" className="romaji-reveal" onClick={() => dispatch({ type: 'show-hint' })}>
                  Show romaji hint
                </button>
              )}
            </div>
          )}

          <div className={`quiz-choices ${japaneseChoices ? 'kana-choices' : ''}`} role="group" aria-label="Answers">
            {q.choices.map((c, i) => {
              const status =
                state.phase === 'feedback' ? (i === q.correctIndex ? 'correct' : i === state.selected ? 'wrong' : 'dim') : '';
              return (
                <button
                  key={c.itemId + i}
                  type="button"
                  className={`choice ${status} ${status === 'wrong' ? 'anim-shake' : ''}`}
                  onClick={() => answer(i)}
                  disabled={state.phase !== 'answering'}
                  aria-label={`${i + 1}: ${c.label}${status === 'correct' ? ' (correct answer)' : status === 'wrong' ? ' (your answer, incorrect)' : ''}`}
                >
                  <span className="choice-key" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className={japaneseChoices ? 'kana' : ''} lang={japaneseChoices ? 'ja' : undefined}>
                    {c.label}
                  </span>
                  {status === 'correct' && <Icon name="check" className="choice-mark" />}
                  {status === 'wrong' && <Icon name="x" className="choice-mark" />}
                </button>
              );
            })}
          </div>

          {state.phase === 'feedback' && lastAnswer && !(timeLimitMs && lastAnswer.correct) && (
            <motion.div
              className={`feedback ${lastAnswer.correct ? 'ok' : 'bad'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
            >
              <div className="feedback-text">
                <strong>{lastAnswer.correct ? 'Correct!' : `The answer is ${correctChoice.label}.`}</strong>
                <span className="small">{explain(q, lastAnswer.chosenItemId, lastAnswer.correct, romajiAssist)}</span>
              </div>
              <div className="row">
                <SpeakButton text={item.speech ?? item.kana} label={`Replay ${item.kana}`} />
                {!(stopOnMistake && !lastAnswer.correct) && (
                  <button ref={nextRef} type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'next', now: Date.now() })}>
                    {state.index + 1 >= state.questions.length ? 'See results' : 'Next'}
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}

/** Short explanation shown after an answer, focused on why. */
function explain(q: QuizQuestion, chosenItemId: string, correct: boolean, assist: RomajiAssist): string {
  const item = getItem(q.itemId);
  if (!item) return '';
  const chosen = getItem(chosenItemId);
  if (item.kind === 'kana') {
    const tip = item.mnemonic?.shape ?? item.pronunciation;
    if (correct) return `${item.kana} = ${item.romaji}. ${item.mnemonic ? item.mnemonic.story : ''}`.trim();
    const confusion = chosen && chosen.kind === 'kana' ? `You picked ${chosen.kana} (${chosen.romaji}). ` : '';
    return `${confusion}${item.kana} is "${item.romaji}". ${tip}`;
  }
  if (item.kind === 'kanji') {
    const on = item.onyomi.map((r) => r.kana).join('、');
    const kun = item.kunyomi.map((r) => r.kana + (r.okurigana ? `(${r.okurigana})` : '')).join('、');
    const readings = [kun && `kun: ${kun}`, on && `on: ${on}`].filter(Boolean).join(' · ');
    const wrong = !correct && chosen?.kind === 'kanji' && q.type !== 'kanji-reading' ? `${chosen.kana} means "${chosen.meaning}". ` : '';
    return `${wrong}${item.kana} means "${item.meaning}" (${readings}). ${item.readingNote ?? ''}`.trim();
  }
  const reading = assist === 'none' && q.type === 'word-to-meaning' ? '' : ` (${item.romaji})`;
  const shown = q.type === 'word-to-meaning' || q.type === 'reading' ? q.prompt : item.kana;
  const base = `${shown}${shown !== item.kana ? ` 「${item.kana}」` : ''}${reading} means "${item.meaning}".`;
  if (correct) return item.note ? `${base} ${item.note}` : base;
  if (q.type === 'reading') {
    const chosenLabel = q.choices.find((c) => c.itemId === chosenItemId)?.label;
    return `${chosenLabel ? `"${chosenLabel}" isn't right. ` : ''}${base}${item.note ? ` ${item.note}` : ''}`;
  }
  return `${chosen && chosen.kind === 'word' ? `${chosen.kana} means "${chosen.meaning}". ` : ''}${base}`;
}
