import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { getKanaByChar, getKanjiByChar } from '../../curriculum/registry';
import type { KanaItem, KanjiItem } from '../../types/curriculum';
import type { WritingEvaluation, WritingMode } from '../../types/writing';
import { getStrokeTemplates, WRITABLE_CHARACTERS } from './recognition/templates';
import { evaluateWriting } from './recognition/evaluateWriting';
import { useDrawingCanvas } from './canvas/useDrawingCanvas';
import { TemplateOverlay } from './TemplateOverlay';
import { StrokeOrderAnimation } from './StrokeOrderAnimation';
import { recordWritingPractice } from '../../services/learningService';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useCharacterProgressMap } from '../../hooks/useLiveData';
import { useUiStore } from '../../stores/uiStore';
import { audioService } from '../../services/audioService';
import { Icon } from '../../components/shared/Icon';
import { PageHeader, SpeakButton } from '../../components/shared/Bits';
import './writing.css';

type Writable = KanaItem | KanjiItem;
const isKana = (k: Writable): k is KanaItem => k.kind === 'kana';
const GROUPS: { label: string; test: (k: Writable) => boolean }[] = [
  { label: 'Hiragana', test: (k) => isKana(k) && k.moduleId === 'hiragana' && k.group === 'basic' },
  { label: 'が ぱ', test: (k) => isKana(k) && k.moduleId === 'hiragana' && (k.group === 'dakuten' || k.group === 'handakuten') },
  { label: 'Katakana', test: (k) => isKana(k) && k.moduleId === 'katakana' && k.group === 'basic' },
  { label: 'ガ パ', test: (k) => isKana(k) && k.moduleId === 'katakana' && (k.group === 'dakuten' || k.group === 'handakuten') },
  { label: 'Kanji', test: (k) => k.kind === 'kanji' },
];
const writable = (ch: string): Writable | undefined => getKanaByChar(ch) ?? getKanjiByChar(ch);

export default function WritingPage() {
  const { character } = useParams();
  const navigate = useNavigate();
  const current = character && WRITABLE_CHARACTERS.includes(character) ? character : 'あ';
  const item = writable(current);
  const progress = useCharacterProgressMap();
  const [mode, setMode] = useState<WritingMode>('trace');
  const [group, setGroup] = useState(() => Math.max(0, GROUPS.findIndex((g) => item && g.test(item))));

  const choices = useMemo(
    () =>
      WRITABLE_CHARACTERS.map((ch) => writable(ch)).filter((k): k is Writable => Boolean(k) && GROUPS[group]!.test(k!)),
    [group],
  );

  return (
    <div className="page writing-page">
      <PageHeader title="Writing practice" ja="かく">
        Optional practice that never blocks your lessons. Trace over the guide, or write freehand and get feedback on size, balance, stroke count, direction and order.
      </PageHeader>

      <div className="writing-layout">
        <aside className="card writing-picker" aria-label="Choose a character">
          <div className="segmented" role="group" aria-label="Character set">
            {GROUPS.map((g, i) => (
              <button key={g.label} type="button" aria-pressed={group === i} onClick={() => setGroup(i)}>
                {g.label}
              </button>
            ))}
          </div>
          <div className="picker-grid">
            {choices.map((k) => {
              const p = progress?.get(k.id);
              return (
                <button
                  key={k.id}
                  type="button"
                  lang="ja"
                  className={`picker-cell kana ${k.kana === current ? 'is-current' : ''} ${p?.learnedAt ? 'learned' : ''}`}
                  aria-pressed={k.kana === current}
                  aria-label={`${k.kana} (${k.romaji})${p?.writingBest ? `, best ${p.writingBest}` : ''}`}
                  onClick={() => navigate(`/writing/${encodeURIComponent(k.kana)}`)}
                >
                  {k.kana}
                  {p && p.writingBest > 0 && <span className="picker-best">{p.writingBest}</span>}
                </button>
              );
            })}
          </div>
          <p className="small text-faint">Numbers show your best score. Darker characters are ones you have learned.</p>
        </aside>

        {item ? <WritingPad key={`${current}-${mode}`} item={item} mode={mode} setMode={setMode} /> : null}
      </div>
    </div>
  );
}

function WritingPad({ item, mode, setMode }: { item: Writable; mode: WritingMode; setMode: (m: WritingMode) => void }) {
  const templates = getStrokeTemplates(item.kana)!;
  const [evaluation, setEvaluation] = useState<WritingEvaluation | null>(null);
  const [peek, setPeek] = useState(false);
  const celebrate = useUiStore((s) => s.celebrate);
  const canvas = useDrawingCanvas({ onStrokeEnd: () => audioService.play('stroke') });

  const check = useAsyncAction(
    useCallback(async () => {
      const result = evaluateWriting(canvas.getStrokes(), templates, { mode, character: item.kana });
      setEvaluation(result);
      if (result.drawnStrokes === 0) return;
      audioService.play(result.stars >= 2 ? 'correct' : 'tap');
      const summary = await recordWritingPractice(item.id, mode, result, canvas.elapsedMs());
      celebrate(summary);
    }, [canvas, templates, mode, item, celebrate]),
  );

  const reset = () => {
    canvas.clear();
    setEvaluation(null);
  };

  const highlight = mode === 'trace' && canvas.strokeCount < templates.length ? canvas.strokeCount : undefined;

  return (
    <section className="writing-main" aria-label={`Write ${item.kana}`}>
      <div className="writing-head">
        <div className="row">
          <span className="kana writing-char" lang="ja">
            {item.kana}
          </span>
          <div className="stack" style={{ gap: 0 }}>
            <strong className="romaji" style={{ fontSize: 'var(--step-2)' }}>
              {item.kind === 'kanji' ? item.meaning : item.romaji}
            </strong>
            <span className="small text-soft">
              {templates.length} stroke{templates.length === 1 ? '' : 's'}
            </span>
          </div>
          <SpeakButton text={item.speech ?? item.kana} />
        </div>
        <div className="segmented" role="group" aria-label="Writing mode">
          <button type="button" aria-pressed={mode === 'trace'} onClick={() => setMode('trace')}>
            Trace
          </button>
          <button type="button" aria-pressed={mode === 'freehand'} onClick={() => setMode('freehand')}>
            Freehand
          </button>
        </div>
      </div>

      <div className="writing-body">
        <div className="writing-canvas-col">
          <div className="canvas-frame grid-square">
            <TemplateOverlay character={item.kana} highlight={highlight} showGuide={mode === 'trace' || peek} />
            <canvas ref={canvas.canvasRef} className="draw-canvas" aria-label={`Drawing area. Draw ${item.kana} with your finger, stylus or mouse.`} role="img" />
          </div>
          <div className="writing-actions">
            <button type="button" className="btn btn-ghost" onClick={canvas.undo} disabled={canvas.strokeCount === 0}>
              <Icon name="undo" size={18} /> Undo
            </button>
            <button type="button" className="btn btn-ghost" onClick={reset} disabled={canvas.strokeCount === 0 && !evaluation}>
              <Icon name="eraser" size={18} /> Clear
            </button>
            {mode === 'freehand' && (
              <button type="button" className="btn btn-ghost" aria-pressed={peek} onClick={() => setPeek((p) => !p)}>
                <Icon name="eye" size={18} /> {peek ? 'Hide guide' : 'Peek'}
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={() => void check.run()} disabled={canvas.strokeCount === 0 || check.pending}>
              <Icon name="check" size={18} /> Check
            </button>
          </div>
          <p className="small text-soft" aria-live="polite">
            Strokes drawn: {canvas.strokeCount} of {templates.length}
          </p>
        </div>

        <div className="writing-side">
          {evaluation ? (
            <Feedback evaluation={evaluation} onRetry={reset} />
          ) : (
            <div className="card stack">
              <strong>Stroke order</strong>
              <StrokeOrderAnimation character={item.kana} size={180} />
              <p className="small text-soft">
                {mode === 'trace'
                  ? 'Follow the numbered dots. The red arrow shows which way to draw each stroke.'
                  : 'Write the character from memory, using the whole square. Press Check when you are done.'}
              </p>
            </div>
          )}
          <p className="small text-faint">
            Feedback compares your strokes to a model character. It is an approximate guide, not a strict judge of handwriting.{' '}
            <Link to="/chart">See the chart</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}

function Feedback({ evaluation, onRetry }: { evaluation: WritingEvaluation; onRetry: () => void }) {
  return (
    <div className="card stack writing-feedback" aria-live="polite">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="stat">
          <span className="value">{evaluation.score}</span>
          <span className="label">out of 100</span>
        </div>
        <span className="stars" aria-label={`${evaluation.stars} of 3 stars`}>
          {[0, 1, 2].map((i) => (
            <Icon key={i} name="star" size={28} className={i < evaluation.stars ? 'star on' : 'star'} />
          ))}
        </span>
      </div>
      <p>
        <strong>{evaluation.summary}</strong>
      </p>
      {evaluation.issues.length > 0 && (
        <ul className="issue-list">
          {evaluation.issues.map((issue, i) => (
            <li key={i}>{issue.message}</li>
          ))}
        </ul>
      )}
      <button type="button" className="btn btn-secondary" onClick={onRetry}>
        <Icon name="replay" size={18} /> Write it again
      </button>
    </div>
  );
}
