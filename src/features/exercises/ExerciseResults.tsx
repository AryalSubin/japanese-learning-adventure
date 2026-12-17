import type { ReactNode } from 'react';
import type { Exercise, ExerciseResult } from '../../types/exercise';
import type { RewardSummary } from '../../types/game';
import { Seal } from '../../components/shared/Bits';
import { Jp } from '../../components/japanese/Jp';
import { EXERCISE_PASS, correctedSentence } from '../../services/exerciseEngine';

interface Props {
  title: string;
  exercises: readonly Exercise[];
  results: readonly ExerciseResult[];
  accuracy: number;
  passed: boolean;
  summary?: RewardSummary | undefined;
  children?: ReactNode;
}

/** The correct answer of an exercise, as Japanese markup or English. */
function answerOf(ex: Exercise): { ja?: string; en?: string } {
  switch (ex.kind) {
    case 'choice': {
      const text = ex.options[ex.answer]!.text;
      return ex.optionsJa ? { ja: text } : { en: text };
    }
    case 'order':
      return { ja: ex.tokens.join(' '), en: ex.en };
    case 'mistake':
      return { ja: correctedSentence(ex), en: ex.en };
    case 'match':
      return { en: ex.pairs.map((p) => p.en).join(' · ') };
  }
}

/** Results for a grammar or conversation session, with each missed exercise explained again. */
export function ExerciseResults({ title, exercises, results, accuracy, passed, summary, children }: Props) {
  const missed = results.filter((r) => !r.correct).map((r) => exercises.find((e) => e.id === r.exerciseId)).filter((e): e is Exercise => !!e);
  const correct = results.filter((r) => r.correct).length;
  return (
    <div className="results">
      <div className="panel results-hero">
        {passed && <Seal size={72} stamped label="Passed" />}
        <div className="stack" style={{ gap: 4 }}>
          <p className="text-soft">{title}</p>
          <div className="results-score">{Math.round(accuracy * 100)}%</div>
          <p>
            {correct} of {results.length} correct
          </p>
          {!passed && (
            <p className="text-soft">
              You need {Math.round(EXERCISE_PASS * 100)}% to complete this. Read the notes below, then have another go.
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
          <h2 style={{ fontSize: 'var(--step-1)' }}>Worth another look</h2>
          <ul className="mistake-list">
            {missed.map((ex) => {
              const a = answerOf(ex);
              const explanation = ex.kind === 'match' ? ex.explanation : ex.explanation;
              return (
                <li key={ex.id} style={{ display: 'grid', gap: 'var(--s-1)' }}>
                  <span className="small text-soft">{ex.prompt}</span>
                  {a.ja && (
                    <span lang="ja" style={{ fontSize: 'var(--step-1)' }}>
                      <Jp text={a.ja} furigana="all" spaced={false} />
                    </span>
                  )}
                  {a.en && <span className="small">{a.en}</span>}
                  {explanation && <span className="small text-soft">{explanation}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <div className="row">{children}</div>
    </div>
  );
}
