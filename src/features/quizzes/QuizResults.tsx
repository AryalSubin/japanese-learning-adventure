import type { ReactNode } from 'react';
import type { QuizResult } from '../../types/quiz';
import type { RewardSummary } from '../../types/game';
import { getItem } from '../../curriculum/registry';
import { Seal, SpeakButton } from '../../components/shared/Bits';
import { formatDuration } from '../../utils/date';

interface Props {
  result: QuizResult;
  summary?: RewardSummary | undefined;
  passed?: boolean | undefined;
  passThreshold?: number;
  title?: string;
  children?: ReactNode;
}

/** Results with the characters to revise. Rewards shown come from the saved transaction. */
export function QuizResults({ result, summary, passed, passThreshold, title, children }: Props) {
  const pct = Math.round(result.accuracy * 100);
  const missed = [...new Set(result.answers.filter((a) => !a.correct).map((a) => a.itemId))];
  return (
    <div className="results">
      <div className="panel results-hero">
        {passed && <Seal size={72} stamped label="Lesson passed" />}
        <div className="stack" style={{ gap: 4 }}>
          <p className="text-soft">{title ?? 'Results'}</p>
          <div className="results-score">{pct}%</div>
          <p>
            {result.correct} of {result.total} correct · {formatDuration(result.activeMs)}
          </p>
          {passed === false && passThreshold !== undefined && (
            <p className="text-soft">
              You need {Math.round(passThreshold * 100)}% to pass. Nothing you earned is lost; have another go when you're ready.
            </p>
          )}
        </div>
        {summary && (summary.xp > 0 || summary.coins > 0) && (
          <div className="row" style={{ marginLeft: 'auto' }}>
            {summary.xp > 0 && <span className="xp-pill">+{summary.xp} XP</span>}
            {summary.coins > 0 && <span className="coin">+{summary.coins}</span>}
          </div>
        )}
      </div>

      {missed.length > 0 && (
        <section className="card stack">
          <h2 style={{ fontSize: 'var(--step-1)' }}>To revise</h2>
          <p className="text-soft small">These will come back sooner in your revision sessions.</p>
          <ul className="mistake-list">
            {missed.map((id) => {
              const item = getItem(id);
              if (!item) return null;
              return (
                <li key={id}>
                  <span className="kana" lang="ja">
                    {item.kana}
                  </span>
                  <span className="romaji" style={{ fontWeight: 700 }}>
                    {item.romaji}
                  </span>
                  {item.kind === 'word' && <span className="text-soft">{item.meaning}</span>}
                  <span style={{ marginLeft: 'auto' }}>
                    <SpeakButton text={item.speech ?? item.kana} size="sm" />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {children}
    </div>
  );
}
