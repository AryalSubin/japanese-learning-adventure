import { Link } from 'react-router';
import { CONVERSATIONS } from '../../curriculum/conversations/data';
import { CAST, REGISTER_LABEL } from '../../curriculum/conversations/cast';
import { useReading, useSkillProgress } from '../../hooks/useReading';
import { useSettings } from '../../hooks/useLiveData';
import { STAGE_INFO } from '../../services/stageService';
import { Jp } from '../../components/japanese/Jp';
import { Icon } from '../../components/shared/Icon';
import { Loading, PageHeader, ProgressBar } from '../../components/shared/Bits';
import type { CastId } from '../../types/conversation';
import './reading.css';

const LEVEL_NAME: Record<number, string> = {
  1: 'First words',
  2: 'Everyday life',
  3: 'Getting around',
  4: 'Real conversations',
  5: 'Challenge',
};

const MAIN_CAST: CastId[] = ['hana', 'ren', 'mika', 'sora', 'mori'];

/** Conversations with the recurring cast, grouped by level. */
export default function ReadPage() {
  const progress = useSkillProgress('conversation');
  const { stage, loaded } = useReading();
  const settings = useSettings();
  if (!progress || !loaded) return <Loading />;
  const done = new Map(progress.filter((p) => p.completedAt).map((p) => [p.skillId, p]));
  const levels = [...new Set(CONVERSATIONS.map((c) => c.level))].sort();
  const nextUp = CONVERSATIONS.find((c) => !done.has(c.id));

  return (
    <div className="page read-page">
      <PageHeader title="Read" ja="よむ">
        Short everyday conversations with the same friends. Read, listen, then answer a few questions.
      </PageHeader>

      <section className="panel read-summary">
        <div className="stack" style={{ gap: 'var(--s-2)', flex: 1, minWidth: '14rem' }}>
          <strong>
            {done.size} of {CONVERSATIONS.length} conversations cleared
          </strong>
          <ProgressBar value={done.size} max={CONVERSATIONS.length} label="Conversations cleared" />
          <p className="small text-soft" style={{ margin: 0 }}>
            Your reading level: <strong>Stage {stage}</strong>, {STAGE_INFO[stage].name}. {STAGE_INFO[stage].description}
            {settings.hardMode && ' Hard Mode is on.'}
          </p>
        </div>
        {nextUp && (
          <Link to={`/read/${nextUp.id}`} className="btn btn-primary btn-lg">
            <Icon name="play" size={18} /> {done.size === 0 ? 'Start reading' : `Continue: ${nextUp.title}`}
          </Link>
        )}
      </section>

      <section aria-labelledby="cast-h" className="stack">
        <h2 id="cast-h" style={{ fontSize: 'var(--step-1)' }}>
          The cast
        </h2>
        <ul className="cast-grid">
          {MAIN_CAST.map((id) => {
            const m = CAST[id];
            return (
              <li key={id} className={`cast-card tone-${m.tone}`}>
                <span className="cast-name" lang="ja">
                  <Jp text={m.ja} furigana="all" spaced={false} />
                </span>
                <strong className="small">{m.name}</strong>
                <span className="small text-soft">{m.role}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {levels.map((level) => (
        <section key={level} aria-labelledby={`lvl-${level}`} className="stack">
          <h2 id={`lvl-${level}`} style={{ fontSize: 'var(--step-1)' }}>
            Level {level} · {LEVEL_NAME[level]}
          </h2>
          <ul className="convo-grid">
            {CONVERSATIONS.filter((c) => c.level === level).map((c) => {
              const rec = done.get(c.id);
              const speakers = [...new Set(c.lines.map((l) => l.speaker))].filter((s) => s !== 'all');
              return (
                <li key={c.id}>
                  <Link to={`/read/${c.id}`} className={`convo-card ${rec ? 'is-done' : ''}`}>
                    <span className="convo-title-ja" lang="ja">
                      <Jp text={c.titleJa} furigana="all" spaced={false} />
                    </span>
                    <strong>{c.title}</strong>
                    <span className="small text-soft">
                      {c.scenario} · {REGISTER_LABEL[c.register]}
                    </span>
                    <span className="convo-meta small">
                      <span className="text-faint">{speakers.map((s) => CAST[s].name).join(', ')}</span>
                      {rec ? (
                        <span className="chip chip-matcha">
                          <Icon name="check" size={12} /> {Math.round(rec.bestAccuracy * 100)}%{rec.hardModeCleared ? ' · Hard' : ''}
                        </span>
                      ) : (
                        <span className="chip">{c.exercises.length} questions</span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
