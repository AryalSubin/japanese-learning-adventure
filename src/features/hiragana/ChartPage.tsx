import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { KANA_ITEMS, lessonTeachingItem, getItem } from '../../curriculum/registry';
import type { KanaItem } from '../../types/curriculum';
import { useCharacterProgressMap, useCompletedLessons, useReviewItems } from '../../hooks/useLiveData';
import { masteryLabel, MAX_BOX } from '../../services/srs';
import { scheduleForReviewNow } from '../../services/learningService';
import { isLessonUnlocked } from '../../services/progression';
import { hasStrokeTemplates } from '../writing/recognition/templates';
import { StrokeOrderAnimation } from '../writing/StrokeOrderAnimation';
import { ExampleList } from '../learning/TeachCards';
import { Dialog } from '../../components/shared/Dialog';
import { Loading, PageHeader, SpeakButton } from '../../components/shared/Bits';
import { useUiStore } from '../../stores/uiStore';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { formatRelativeDue } from '../../utils/date';
import type { CharacterProgressRecord, ReviewItemRecord } from '../../types/db';
import './chart.css';

type View = 'basic' | 'voiced' | 'yoon';

const BASIC_ROWS = ['a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'n-final'];
const VOICED_ROWS = ['g', 'z', 'd', 'b', 'p'];
const YOON_ROWS = ['ky', 'sh', 'ch', 'ny', 'hy', 'my', 'ry', 'gy', 'j', 'by', 'py'];
const VOWELS = ['a', 'i', 'u', 'e', 'o'];
const YOON_VOWELS = ['a', 'u', 'o'];

function vowelOf(item: KanaItem): string {
  if (item.kana === 'ん') return 'n';
  return item.romaji.slice(-1);
}

interface CellState {
  item: KanaItem;
  progress?: CharacterProgressRecord | undefined;
  review?: ReviewItemRecord | undefined;
}

export default function ChartPage() {
  const [view, setView] = useState<View>('basic');
  const [showRomaji, setShowRomaji] = useState(true);
  const [selected, setSelected] = useState<KanaItem | null>(null);
  const progress = useCharacterProgressMap();
  const reviews = useReviewItems();
  const completed = useCompletedLessons();

  const reviewMap = useMemo(() => new Map((reviews ?? []).map((r) => [r.itemId, r])), [reviews]);
  if (!progress || !reviews || !completed) return <Loading />;

  const groupItems = KANA_ITEMS.filter((k) =>
    view === 'basic' ? k.group === 'basic' : view === 'voiced' ? k.group === 'dakuten' || k.group === 'handakuten' : k.group === 'yoon',
  );
  const rows = view === 'basic' ? BASIC_ROWS : view === 'voiced' ? VOICED_ROWS : YOON_ROWS;
  const columns = view === 'yoon' ? YOON_VOWELS : VOWELS;
  const learnedCount = groupItems.filter((k) => progress.get(k.id)?.learnedAt).length;
  const state = (item: KanaItem): CellState => ({ item, progress: progress.get(item.id), review: reviewMap.get(item.id) });

  return (
    <div className="page">
      <PageHeader title="Hiragana chart" ja="ひらがな ひょう">
        Tap any character to hear it, see its strokes and check your progress. Characters you have learned are marked with dots for how well you know them.
      </PageHeader>

      <div className="chart-controls">
        <div className="segmented" role="group" aria-label="Character set">
          {(
            [
              ['basic', 'Basic (46)'],
              ['voiced', 'Voiced (が, ぱ)'],
              ['yoon', 'Combinations'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
        </div>
        <label className="switch">
          <input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} />
          <span className="track" />
          <span>Show romaji</span>
        </label>
        <span className="text-soft small" style={{ marginLeft: 'auto' }}>
          {learnedCount} of {groupItems.length} learned
        </span>
      </div>

      <div className={`kana-chart cols-${columns.length}`} role="table" aria-label="Hiragana chart">
        <div className="chart-row chart-head" role="row">
          <span role="columnheader" />
          {columns.map((v) => (
            <span key={v} role="columnheader" className="chart-col-label">
              {v}
            </span>
          ))}
        </div>
        {rows.map((row) => {
          const inRow = groupItems.filter((k) => k.row === row);
          if (inRow.length === 0) return null;
          return (
            <div className="chart-row" role="row" key={row}>
              <span role="rowheader" className="chart-row-label">
                {row === 'a' ? '–' : row === 'n-final' ? 'n' : row}
              </span>
              {row === 'n-final' ? (
                <ChartCell key="n" state={state(inRow[0]!)} showRomaji={showRomaji} onSelect={setSelected} />
              ) : (
                columns.map((v) => {
                  const item = inRow.find((k) => vowelOf(k) === v);
                  return item ? (
                    <ChartCell key={v} state={state(item)} showRomaji={showRomaji} onSelect={setSelected} />
                  ) : (
                    <span key={v} role="cell" className="chart-cell empty-cell" aria-hidden="true" />
                  );
                })
              )}
            </div>
          );
        })}
      </div>

      <div className="chart-legend small text-soft" aria-label="Legend">
        <span>
          <span className="legend-cell unseen" /> Not started
        </span>
        <span>
          <span className="legend-cell seen" /> Introduced
        </span>
        <span>
          <span className="mastery-dots" aria-hidden="true">
            <i className="on" />
            <i className="on" />
            <i />
            <i />
            <i />
          </span>{' '}
          Memory strength (more dots = stronger)
        </span>
      </div>

      {view === 'basic' && (
        <p className="small text-soft" style={{ marginTop: 'var(--s-4)' }}>
          Gaps in the chart are sounds hiragana no longer uses (yi, ye, wi, wu, we). を is read “o” and is used as a particle.
        </p>
      )}

      <CharacterDetail item={selected} completed={completed} state={selected ? state(selected) : undefined} onClose={() => setSelected(null)} />
    </div>
  );
}

function Dots({ box }: { box: number }) {
  return (
    <span className="mastery-dots" aria-hidden="true">
      {Array.from({ length: MAX_BOX }, (_, i) => (
        <i key={i} className={i < box ? 'on' : ''} />
      ))}
    </span>
  );
}

function ChartCell({ state, showRomaji, onSelect }: { state: CellState; showRomaji: boolean; onSelect: (i: KanaItem) => void }) {
  const { item, progress, review } = state;
  const learned = Boolean(progress?.learnedAt);
  const seen = Boolean(progress?.introducedAt);
  const box = review?.box ?? 0;
  const status = learned ? masteryLabel(box) : seen ? 'Introduced' : 'Not started';
  return (
    <button
      type="button"
      role="cell"
      className={`chart-cell ${learned ? 'learned' : seen ? 'seen' : 'unseen'}`}
      onClick={() => onSelect(item)}
      aria-label={`${item.kana}, ${item.romaji}. ${status}`}
    >
      <span className="kana chart-kana" lang="ja">
        {item.kana}
      </span>
      {showRomaji && <span className="chart-romaji">{item.romaji}</span>}
      {learned && <Dots box={box} />}
    </button>
  );
}

function CharacterDetail({ item, state, completed, onClose }: { item: KanaItem | null; state: CellState | undefined; completed: Set<string>; onClose: () => void }) {
  const toast = useUiStore((s) => s.toast);
  const review = useAsyncAction(async (id: string) => {
    const ok = await scheduleForReviewNow(id);
    toast(ok ? 'Added to your revision queue. It is due now.' : 'Pass this character’s lesson first to add it to revision.');
  });
  if (!item || !state) return <Dialog open={false} title="" onClose={onClose} children={null} />;
  return <CharacterDetailBody item={item} state={state} completed={completed} onClose={onClose} onReview={() => void review.run(item.id)} reviewPending={review.pending} />;
}

function CharacterDetailBody({
  item,
  state,
  completed,
  onClose,
  onReview,
  reviewPending,
}: {
  item: KanaItem;
  state: CellState;
  completed: Set<string>;
  onClose: () => void;
  onReview: () => void;
  reviewPending: boolean;
}) {
  const lesson = lessonTeachingItem(item.id);
  const unlocked = lesson ? isLessonUnlocked(lesson.id, completed) : false;
  const p = state.progress;
  const base = item.baseId ? getItem(item.baseId) : undefined;
  const total = (p?.correct ?? 0) + (p?.incorrect ?? 0);

  return (
    <Dialog
      open
      title={`${item.kana} · ${item.romaji}`}
      onClose={onClose}
      className="char-dialog"
      actions={
        <>
          {lesson && unlocked && (
            <Link to={`/learn/${lesson.id}`} className="btn btn-ghost" onClick={onClose}>
              Open lesson
            </Link>
          )}
          {hasStrokeTemplates(item.kana) && (
            <Link to={`/writing/${encodeURIComponent(item.kana)}`} className="btn btn-ghost" onClick={onClose}>
              Practise writing
            </Link>
          )}
          {state.review && (
            <button type="button" className="btn btn-secondary" disabled={reviewPending} onClick={onReview}>
              Review now
            </button>
          )}
        </>
      }
    >
      <div className="char-detail">
        <div className="char-detail-visual">
          {hasStrokeTemplates(item.kana) ? (
            <StrokeOrderAnimation character={item.kana} size={200} />
          ) : (
            <span className="kana-hero" lang="ja">
              {item.kana}
            </span>
          )}
          <div className="row" style={{ justifyContent: 'center' }}>
            <SpeakButton text={item.speech ?? item.kana} />
            <span className="teach-romaji" style={{ fontSize: 'var(--step-3)' }}>
              {item.romaji}
            </span>
          </div>
        </div>
        <div className="stack">
          <p>{item.pronunciation}</p>
          {base && (
            <p className="small text-soft">
              Based on <span className="kana">{base.kana}</span> ({base.romaji}).
            </p>
          )}
          {item.mnemonic && (
            <p className="mnemonic small">
              <span aria-hidden="true">{item.mnemonic.emoji}</span> {item.mnemonic.story}
            </p>
          )}
          <div className="char-stats">
            <div className="stat">
              <span className="value">{p?.learnedAt ? masteryLabel(state.review?.box) : p?.introducedAt ? 'Introduced' : 'New'}</span>
              <span className="label">Memory strength</span>
            </div>
            <div className="stat">
              <span className="value">{total ? `${Math.round(((p?.correct ?? 0) / total) * 100)}%` : '–'}</span>
              <span className="label">{total ? `${p?.correct} of ${total} correct` : 'No answers yet'}</span>
            </div>
            <div className="stat">
              <span className="value" style={{ fontSize: 'var(--step-1)' }}>
                {state.review ? formatRelativeDue(state.review.dueAt) : '–'}
              </span>
              <span className="label">Next review</span>
            </div>
          </div>
          <ExampleList examples={item.examples.slice(0, 2)} />
        </div>
      </div>
    </Dialog>
  );
}
