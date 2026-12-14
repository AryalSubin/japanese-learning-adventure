import { useMemo } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { getActiveProfileId } from '../../database/init';
import { progressRepository } from '../../database/repositories/progressRepository';
import { computeAchievementStats } from '../../game/achievements/achievementService';
import { ACHIEVEMENTS } from '../../game/achievements/definitions';
import { getItem, KANA_ITEMS } from '../../curriculum/registry';
import { useAchievements, useActivity, useGameState, useLearnerStats } from '../../hooks/useLiveData';
import { errorRate, MASTERY_LABELS, MAX_BOX } from '../../services/srs';
import { labelForKind } from '../../services/learningService';
import { addDays, formatDuration, formatRelativeDue, toLocalDateKey, fromDateKey } from '../../utils/date';
import { BarChart } from '../../components/charts/BarChart';
import { Loading, PageHeader, ProgressBar, Seal, SpeakButton } from '../../components/shared/Bits';
import './progress.css';

/** Sequential single-hue ramp (matcha, light → dark) for memory strength. */
const MASTERY_RAMP = ['#e3e8d8', '#c5d3ab', '#a2b980', '#7f9c59', '#5d7c3d', '#3f5729'];

export default function ProgressPage() {
  const stats = useLearnerStats();
  const game = useGameState();
  const activity = useActivity();
  const unlocked = useAchievements();
  const profileId = getActiveProfileId();
  const attempts = useLiveQuery(() => progressRepository.recentQuizAttempts(profileId, 14), [profileId]);
  const achievementStats = useLiveQuery(() => computeAchievementStats(profileId), [profileId]);

  const daily = useMemo(() => {
    if (!activity) return [];
    const today = toLocalDateKey();
    const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
    const totals = new Map<string, number>();
    for (const a of activity) totals.set(a.date, (totals.get(a.date) ?? 0) + a.activeMs);
    return days.map((d) => {
      const minutes = Math.round((totals.get(d) ?? 0) / 60000);
      const date = fromDateKey(d);
      return {
        key: d,
        label: date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
        value: minutes,
        display: minutes ? `${minutes} min` : 'No study',
      };
    });
  }, [activity]);

  if (!stats || !game || !activity || !unlocked || !attempts || !achievementStats) return <Loading />;

  const totalMs = activity.reduce((sum, a) => sum + a.activeMs, 0);
  const now = Date.now();
  const itemStats = [...stats.itemStats.values()].filter((s) => getItem(s.itemId));
  const boxCounts = Array.from({ length: MAX_BOX + 1 }, (_, b) => itemStats.filter((s) => stats.learnedItemIds.has(s.itemId) && (s.box ?? 0) === b).length);
  const learnedTotal = boxCounts.reduce((a, b) => a + b, 0);
  const weak = itemStats
    .filter((s) => s.incorrect > 0)
    .sort((a, b) => errorRate(b) - errorRate(a) || b.incorrect - a.incorrect)
    .slice(0, 8);
  const upcoming = itemStats
    .filter((s) => s.dueAt !== undefined)
    .sort((a, b) => a.dueAt! - b.dueAt!)
    .slice(0, 8);
  const accuracyData = [...attempts].reverse().map((a, i) => ({
    key: a.id,
    label: `${i + 1}`,
    value: Math.round(a.accuracy * 100),
    display: `${Math.round(a.accuracy * 100)}% · ${labelForKind(a.kind)}`,
  }));
  const unlockedMap = new Map(unlocked.map((u) => [u.achievementId, u]));
  const kanaTotal = KANA_ITEMS.length;

  return (
    <div className="page">
      <PageHeader title="Your progress" ja="きろく">
        Everything here is stored on this device. Export a backup in Settings to keep it safe.
      </PageHeader>

      <section className="progress-stats" aria-label="Summary">
        <div className="stat">
          <span className="value">{stats.basicKanaLearned}/46</span>
          <span className="label">Basic hiragana</span>
          <ProgressBar value={stats.basicKanaLearned} max={46} label="Basic hiragana learned" />
        </div>
        <div className="stat">
          <span className="value">
            {stats.kanaLearned}/{kanaTotal}
          </span>
          <span className="label">All hiragana incl. dakuten &amp; combinations</span>
          <ProgressBar value={stats.kanaLearned} max={kanaTotal} label="All hiragana learned" />
        </div>
        <div className="stat">
          <span className="value">{stats.wordsLearned}</span>
          <span className="label">Words &amp; phrases learned</span>
        </div>
        <div className="stat">
          <span className="value">{stats.recentAccuracy === null ? '–' : `${Math.round(stats.recentAccuracy * 100)}%`}</span>
          <span className="label">Recent accuracy</span>
        </div>
        <div className="stat">
          <span className="value">{formatDuration(totalMs)}</span>
          <span className="label">Total study time</span>
        </div>
        <div className="stat">
          <span className="value">{game.streakLongest}</span>
          <span className="label">Longest streak (days)</span>
        </div>
      </section>

      <div className="progress-grid">
        <section className="card stack">
          <h2 className="h-card">Memory strength</h2>
          {learnedTotal === 0 ? (
            <p className="text-soft">Pass a lesson to start building memory strength.</p>
          ) : (
            <>
              <div className="mastery-bar" role="img" aria-label={MASTERY_LABELS.map((l, i) => `${l}: ${boxCounts[i]}`).join(', ')}>
                {boxCounts.map((count, i) =>
                  count > 0 ? <span key={i} style={{ flex: count, background: MASTERY_RAMP[i] }} title={`${MASTERY_LABELS[i]}: ${count}`} /> : null,
                )}
              </div>
              <div className="mastery-legend">
                {MASTERY_LABELS.map((label, i) => (
                  <span key={label}>
                    <i style={{ background: MASTERY_RAMP[i] }} />
                    {label} <strong style={{ color: 'var(--text)' }}>{boxCounts[i]}</strong>
                  </span>
                ))}
              </div>
              <p className="small text-soft">Each correct review moves a character up a level and spaces out its next review. A mistake moves it back so you see it again soon.</p>
            </>
          )}
        </section>

        <section className="card stack">
          <h2 className="h-card">Study time, last 14 days</h2>
          {daily.every((d) => d.value === 0) ? (
            <p className="text-soft">Time spent in lessons and practice will show here, day by day.</p>
          ) : (
            <BarChart data={daily} title="Minutes studied per day over the last 14 days" labelEvery={3} />
          )}
        </section>

        <section className="card stack">
          <h2 className="h-card">Recent quiz scores</h2>
          {accuracyData.length === 0 ? (
            <p className="text-soft">Your quiz scores will appear here.</p>
          ) : (
            <BarChart data={accuracyData} title="Accuracy of your most recent quizzes, oldest first" max={100} reference={{ value: 80, label: '80% pass' }} />
          )}
        </section>

        <section className="card stack">
          <div className="section-title" style={{ marginBottom: 0 }}>
            <h2 className="h-card">Revision queue</h2>
            {stats.reviewsDue > 0 && (
              <Link to="/practice/revision" className="btn btn-primary btn-sm">
                Review {stats.reviewsDue} now
              </Link>
            )}
          </div>
          {upcoming.length === 0 ? (
            <p className="text-soft">Characters join the queue once you pass their lesson.</p>
          ) : (
            <ul className="item-list">
              {upcoming.map((s) => {
                const item = getItem(s.itemId)!;
                return (
                  <li key={s.itemId}>
                    <span className="kana item-kana" lang="ja">
                      {item.kana}
                    </span>
                    <span className="romaji">{item.romaji}</span>
                    <span className={`small ${s.dueAt! <= now ? 'due-now' : 'text-soft'}`} style={{ marginLeft: 'auto' }}>
                      {formatRelativeDue(s.dueAt!, now)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card stack">
          <div className="section-title" style={{ marginBottom: 0 }}>
            <h2 className="h-card">Tricky characters</h2>
            {weak.length > 0 && (
              <Link to="/practice/mistakes" className="btn btn-secondary btn-sm">
                Practise these
              </Link>
            )}
          </div>
          {weak.length === 0 ? (
            <p className="text-soft">No mistakes recorded yet.</p>
          ) : (
            <ul className="item-list">
              {weak.map((s) => {
                const item = getItem(s.itemId)!;
                const total = s.correct + s.incorrect;
                return (
                  <li key={s.itemId}>
                    <span className="kana item-kana" lang="ja">
                      {item.kana}
                    </span>
                    <span className="romaji">{item.romaji}</span>
                    <span className="small text-soft" style={{ marginLeft: 'auto' }}>
                      {s.incorrect} of {total} wrong
                    </span>
                    <SpeakButton text={item.speech ?? item.kana} size="sm" />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section style={{ marginTop: 'var(--s-7)' }} aria-labelledby="ach-h">
        <div className="section-title">
          <h2 id="ach-h">Achievements</h2>
          <span className="text-soft small">
            {unlocked.length} of {ACHIEVEMENTS.length}
          </span>
        </div>
        <div className="achievement-grid">
          {ACHIEVEMENTS.map((def) => {
            const record = unlockedMap.get(def.id);
            const [cur, target] = def.progress(achievementStats);
            return (
              <article key={def.id} className={`achievement ${record ? 'unlocked' : 'locked'}`}>
                <span className="achievement-icon" aria-hidden="true">
                  {def.icon}
                </span>
                <div className="stack" style={{ gap: 4, flex: 1 }}>
                  <strong>{def.title}</strong>
                  <span className="small text-soft">{def.description}</span>
                  {record ? (
                    <span className="small text-faint">Unlocked {new Date(record.unlockedAt).toLocaleDateString()}</span>
                  ) : (
                    <>
                      <ProgressBar value={Math.min(cur, target)} max={target} label={`${def.title} progress`} />
                      <span className="small text-faint">
                        {Math.min(cur, target)} / {target}
                      </span>
                    </>
                  )}
                </div>
                {record && <Seal size={36} label="Unlocked" />}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
