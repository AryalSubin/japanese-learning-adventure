import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { ExerciseResult } from '../../types/exercise';
import type { RewardSummary } from '../../types/game';
import type { Conversation, DialogueLine } from '../../types/conversation';
import { CONVERSATIONS, getConversation } from '../../curriculum/conversations/data';
import { CAST, REGISTER_LABEL } from '../../curriculum/conversations/cast';
import { getGrammarPoint } from '../../curriculum/grammar/points';
import { useReading, useSkillProgress } from '../../hooks/useReading';
import { useSettings } from '../../hooks/useLiveData';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useUiStore } from '../../stores/uiStore';
import { submitExerciseSession } from '../../services/exerciseService';
import { STAGE_INFO, type Assistance } from '../../services/stageService';
import { Jp, JpSentence, type FuriganaMode } from '../../components/japanese/Jp';
import { Icon } from '../../components/shared/Icon';
import { Loading, SpeakButton } from '../../components/shared/Bits';
import { jpPlain, jpReading } from '../../utils/furigana';
import { ExerciseRunner } from '../exercises/ExerciseRunner';
import { ExerciseResults } from '../exercises/ExerciseResults';
import { PetCorner } from '../pets/PetCorner';
import { ReadingToolbar } from './ReadingToolbar';
import '../exercises/exercises.css';
import './reading.css';

type Stage = 'read' | 'practice' | 'results';

export interface LineDisplay {
  furigana: FuriganaMode;
  romaji: 'show' | 'tap' | 'hide';
  translation: 'show' | 'tap' | 'after';
  spaced: boolean;
  vocab: boolean;
  grammar: boolean;
  notes: boolean;
  revealed: boolean;
  knownKanji: ReadonlySet<string>;
}

/** What to show for each line: the stage and switches, with Hard Mode hiding all help until the questions are answered. */
export function lineDisplay(
  assist: Assistance,
  s: { hardMode: boolean; readingVocab: boolean; readingGrammar: boolean; readingNotes: boolean },
  revealed: boolean,
  knownKanji: ReadonlySet<string>,
): LineDisplay {
  if (s.hardMode && !revealed)
    return { furigana: 'none', romaji: 'hide', translation: 'after', spaced: false, vocab: false, grammar: false, notes: false, revealed, knownKanji };
  if (s.hardMode)
    return { furigana: 'unknown', romaji: 'tap', translation: 'show', spaced: false, vocab: s.readingVocab, grammar: s.readingGrammar, notes: s.readingNotes, revealed, knownKanji };
  return { furigana: assist.furigana, romaji: assist.romaji, translation: assist.translation, spaced: assist.spaced, vocab: s.readingVocab, grammar: s.readingGrammar, notes: s.readingNotes, revealed, knownKanji };
}

export function DialogueView({ convo, display }: { convo: Conversation; display: LineDisplay }) {
  return (
    <ol className="dialogue" aria-label="Conversation">
      {convo.lines.map((line, i) => (
        <DialogueRow key={i} line={line} display={display} />
      ))}
    </ol>
  );
}

function DialogueRow({ line, display }: { line: DialogueLine; display: LineDisplay }) {
  const who = CAST[line.speaker];
  const hasExtras = (display.vocab && line.vocab?.length) || (display.grammar && line.grammar) || (display.notes && line.note);
  return (
    <li className={`dialogue-line tone-${who.tone}`}>
      <div className="dialogue-speaker">
        <span className="dialogue-name" lang="ja">
          <Jp text={who.ja} furigana={display.furigana === 'none' ? 'none' : 'all'} spaced={false} />
        </span>
        <span className="dialogue-name-en small">{who.name}</span>
      </div>
      <div className="dialogue-bubble">
        <div className="dialogue-text">
          <JpSentence
            text={line.ja}
            en={line.en}
            romaji={display.romaji}
            translation={display.translation}
            answered={display.revealed}
            furigana={display.furigana}
            knownKanji={display.knownKanji}
            spaced={display.spaced}
            size="md"
          />
          <SpeakButton text={jpReading(line.ja)} size="sm" label={`Play ${who.name}’s line`} />
        </div>
        {hasExtras ? (
          <div className="dialogue-extras">
            {display.vocab && line.vocab && line.vocab.length > 0 && (
              <ul className="dialogue-vocab" aria-label="Words">
                {line.vocab.map(([jp, en]) => (
                  <li key={jp}>
                    <span lang="ja">
                      <Jp text={jp} furigana="all" spaced={false} />
                    </span>{' '}
                    <span className="text-soft">{en}</span>
                  </li>
                ))}
              </ul>
            )}
            {display.grammar && line.grammar && (
              <p className="dialogue-hint small">
                <Icon name="bulb" size={14} /> {line.grammar}
              </p>
            )}
            {display.notes && line.note && (
              <p className="dialogue-note small">
                <Icon name="chat" size={14} /> {line.note}
              </p>
            )}
          </div>
        ) : null}
      </div>
    </li>
  );
}

export default function ConversationPage() {
  const { conversationId = '' } = useParams();
  const convo = getConversation(conversationId);
  const settings = useSettings();
  const { assist, knowledge, stage: learnerStage, loaded } = useReading();
  const progress = useSkillProgress('conversation');
  const setFocusMode = useUiStore((s) => s.setFocusMode);
  const celebrate = useUiStore((s) => s.celebrate);
  const [stage, setStage] = useState<Stage>('read');
  const [attempt, setAttempt] = useState(0);
  const [outcome, setOutcome] = useState<{ results: ExerciseResult[]; accuracy: number; passed: boolean; summary: RewardSummary } | null>(null);
  const started = useRef(Date.now());

  useEffect(() => {
    setStage('read');
    setOutcome(null);
    started.current = Date.now();
  }, [conversationId]);
  useEffect(() => {
    setFocusMode(stage === 'practice');
    return () => setFocusMode(false);
  }, [stage, setFocusMode]);

  const finish = useAsyncAction(async (results: ExerciseResult[]) => {
    const out = await submitExerciseSession({
      skillKind: 'conversation',
      skillId: convo!.id,
      results,
      hardMode: settings.hardMode,
      activeMs: Date.now() - started.current,
    });
    setOutcome({ results, ...out });
    setStage('results');
    celebrate(out.summary);
  });

  if (!convo) {
    return (
      <div className="page">
        <div className="empty">
          <strong style={{ color: 'var(--text)' }}>This conversation doesn't exist.</strong>
          <Link to="/read" className="btn btn-primary">
            All conversations
          </Link>
        </div>
      </div>
    );
  }
  if (!loaded || !progress) return <Loading />;

  const record = progress.find((p) => p.skillId === convo.id);
  // Hard Mode reveals help once this conversation has been answered (now or before).
  const revealed = stage === 'results' || (!!record?.completedAt && stage === 'read' && !settings.hardMode) || (stage === 'read' && !!outcome);
  const display = lineDisplay(assist, settings, revealed, knowledge.kanji);
  const index = CONVERSATIONS.findIndex((c) => c.id === convo.id);
  const next = CONVERSATIONS[index + 1];

  const startPractice = () => {
    started.current = Date.now();
    setAttempt((a) => a + 1);
    setStage('practice');
  };

  return (
    <div className={`page conversation-page stage-${stage}`}>
      {stage === 'read' && (
        <>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Link to="/read" className="btn btn-ghost btn-sm">
              <Icon name="arrowLeft" size={16} /> All conversations
            </Link>
            <span className="chip" title={STAGE_INFO[learnerStage].description}>
              Stage {learnerStage}: {STAGE_INFO[learnerStage].name}
            </span>
          </div>
          <header className="conversation-head panel">
            <p className="row" style={{ gap: 'var(--s-2)' }}>
              <span className="chip chip-sakura">{convo.scenario}</span>
              <span className="chip">{REGISTER_LABEL[convo.register]}</span>
              {record?.completedAt && (
                <span className="chip chip-matcha">
                  <Icon name="check" size={14} /> Cleared{record.hardModeCleared ? ' in Hard Mode' : ''}
                </span>
              )}
            </p>
            <h1 lang="ja" className="conversation-title">
              <Jp text={convo.titleJa} furigana={display.furigana === 'none' ? 'none' : 'all'} spaced={false} />
            </h1>
            {(!settings.hardMode || revealed) && <p className="text-soft">{convo.title}</p>}
            <p className="small text-soft">{convo.setting}</p>
            {convo.grammar.length > 0 && (
              <p className="small text-soft">
                Uses:{' '}
                {convo.grammar.map((g, i) => (
                  <span key={g}>
                    {i > 0 && ' · '}
                    <Link to={`/learn/gr-${g.slice(2)}`}>{getGrammarPoint(g)?.pattern}</Link>
                  </span>
                ))}
              </p>
            )}
          </header>
          <ReadingToolbar assist={assist} />
          <DialogueView convo={convo} display={display} />
          <div className="row">
            <button type="button" className="btn btn-primary btn-lg" onClick={startPractice}>
              <Icon name="play" size={18} /> Answer {convo.exercises.length} questions
            </button>
            {next && (
              <Link to={`/read/${next.id}`} className="btn btn-ghost btn-lg">
                Next: {next.title} <Icon name="arrowRight" size={18} />
              </Link>
            )}
          </div>
          <PetCorner context="reading" />
        </>
      )}

      {stage === 'practice' && (
        <>
          <div className="row">
            <button type="button" className="icon-btn" aria-label="Back to the conversation" onClick={() => setStage('read')}>
              <Icon name="close" />
            </button>
            <strong lang="ja">{jpPlain(convo.titleJa)}</strong>
          </div>
          <details className="conversation-peek panel">
            <summary>Look at the conversation again</summary>
            <DialogueView convo={convo} display={{ ...display, vocab: false, grammar: false, notes: false }} />
          </details>
          <ExerciseRunner
            key={attempt}
            exercises={convo.exercises}
            title={convo.title}
            speakerLabel={(id) => CAST[id as keyof typeof CAST]?.name ?? id}
            onFinish={(r) => void finish.run(r)}
          />
          {finish.pending && <Loading label="Saving your results…" />}
        </>
      )}

      {stage === 'results' && outcome && (
        <>
          <ExerciseResults title={convo.title} exercises={convo.exercises} results={outcome.results} accuracy={outcome.accuracy} passed={outcome.passed} summary={outcome.summary}>
            {outcome.passed && next ? (
              <Link to={`/read/${next.id}`} className="btn btn-primary btn-lg">
                Next: {next.title} <Icon name="arrowRight" size={18} />
              </Link>
            ) : (
              <button type="button" className="btn btn-primary btn-lg" onClick={startPractice}>
                <Icon name="replay" size={18} /> Try again
              </button>
            )}
            <Link to="/read" className="btn btn-ghost btn-lg">
              All conversations
            </Link>
          </ExerciseResults>
          <section aria-labelledby="full-convo" className="stack">
            <h2 id="full-convo" style={{ fontSize: 'var(--step-1)' }}>
              The whole conversation, with help
            </h2>
            <DialogueView convo={convo} display={{ ...display, translation: 'show', romaji: display.romaji === 'hide' ? 'tap' : display.romaji, furigana: display.furigana === 'none' ? 'unknown' : display.furigana }} />
          </section>
        </>
      )}
    </div>
  );
}
