import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import {
  useActiveCompanion,
  useCompletedLessons,
  useGameState,
  useLearnerStats,
  useLevel,
  useRecentActivity,
  useTodayMissions,
} from '../../hooks/useLiveData';
import { recommendedLesson, currentChapter } from '../../services/progression';
import { getChapter, getItem, LESSONS_IN_ORDER } from '../../curriculum/registry';
import { ensureDailyMissions } from '../../game/missions/missionService';
import { MISSIONS } from '../../game/missions/definitions';
import { getCompanion } from '../../game/companions/definitions';
import { getActiveProfileId } from '../../database/init';
import { toLocalDateKey, formatDuration } from '../../utils/date';
import { CompanionScene } from '../../components/companion/CompanionScene';
import { Icon } from '../../components/shared/Icon';
import { Loading, ProgressBar, Seal } from '../../components/shared/Bits';
import './dashboard.css';

function timeGreeting(hour: number): { ja: string; en: string } {
  if (hour < 11) return { ja: 'おはよう', en: 'Good morning' };
  if (hour < 18) return { ja: 'こんにちは', en: 'Good afternoon' };
  return { ja: 'こんばんは', en: 'Good evening' };
}

export default function DashboardPage() {
  const completed = useCompletedLessons();
  const stats = useLearnerStats();
  const game = useGameState();
  const level = useLevel();
  const missions = useTodayMissions();
  const activity = useRecentActivity(5);
  const companion = useActiveCompanion();

  // Today's missions are generated on first visit each day (idempotent).
  useEffect(() => {
    void ensureDailyMissions(getActiveProfileId(), toLocalDateKey()).catch(() => undefined);
  }, []);

  const greeting = timeGreeting(new Date().getHours());
  const companionLine = useMemo(() => {
    const def = companion ? getCompanion(companion.companionId) : undefined;
    if (!def) return undefined;
    const day = new Date().getDate();
    return def.lines.greet[day % def.lines.greet.length];
  }, [companion]);

  if (!completed || !stats || !game || !level) return <Loading />;

  const next = recommendedLesson(completed);
  const chapter = next ? getChapter(next.chapterId) : currentChapter(completed);
  const lessonsDone = LESSONS_IN_ORDER.filter((l) => completed.has(l.id)).length;
  const preview = next
    ? next.itemIds
        .slice(0, 5)
        .map((id) => getItem(id))
        .filter((i) => i !== undefined)
    : [];
  const isFresh = lessonsDone === 0;

  return (
    <div className="page dashboard">
      <section className="dash-hero">
        <div className="dash-hero-text">
          <p className="dash-greeting">
            <span lang="ja" className="kana">
              {greeting.ja}
            </span>
            <span className="text-soft">{greeting.en}</span>
          </p>
          {next ? (
            <>
              <h1 className="dash-title">{isFresh ? 'Your first characters are waiting.' : next.title}</h1>
              <p className="text-soft">
                {chapter?.region} · Lesson {LESSONS_IN_ORDER.indexOf(next) + 1} of {LESSONS_IN_ORDER.length}
                {next.summary ? ` · ${next.summary}` : ''}
              </p>
              {preview.length > 0 && (
                <div className="dash-preview" aria-label="Characters in this lesson">
                  {preview.map((item) => (
                    <span key={item.id} className="dash-preview-kana kana" lang="ja">
                      {item.kana}
                    </span>
                  ))}
                </div>
              )}
              <div className="row">
                <Link to={`/learn/${next.id}`} className="btn btn-primary btn-lg">
                  <Icon name="play" size={18} />
                  {isFresh ? 'Start lesson 1' : 'Continue learning'}
                </Link>
                {stats.reviewsDue > 0 && (
                  <Link to="/practice/revision" className="btn btn-secondary btn-lg">
                    Review {stats.reviewsDue} due
                  </Link>
                )}
              </div>
            </>
          ) : (
            <>
              <h1 className="dash-title">Every lesson is complete.</h1>
              <p className="text-soft">Keep your memory fresh with revision and reading practice.</p>
              <div className="row">
                <Link to="/practice/revision" className="btn btn-primary btn-lg">
                  Revise {stats.reviewsDue > 0 ? `${stats.reviewsDue} due` : ''}
                </Link>
                <Link to="/practice/reading" className="btn btn-secondary btn-lg">
                  Reading practice
                </Link>
              </div>
            </>
          )}
        </div>
        <div className="dash-scene">
          <CompanionScene height={300} greeting={companionLine} />
        </div>
      </section>

      <section className="dash-stats" aria-label="Your progress">
        <div className="stat">
          <span className="value">
            {stats.basicKanaLearned}
            <span className="text-faint" style={{ fontSize: 'var(--step-1)' }}>
              /46
            </span>
          </span>
          <span className="label">Basic hiragana learned</span>
        </div>
        <div className="stat">
          <span className="value">{stats.kanaLearned + stats.wordsLearned}</span>
          <span className="label">Characters &amp; words learned</span>
        </div>
        <div className="stat">
          <span className="value dash-streak">
            <Icon name="flame" size={22} />
            {game.streakCurrent}
          </span>
          <span className="label">
            Day streak{game.streakFreezes > 0 ? ` · ${game.streakFreezes} freeze${game.streakFreezes > 1 ? 's' : ''}` : ''}
          </span>
        </div>
        <div className="stat">
          <span className="value">Lv {level.level}</span>
          <ProgressBar value={level.intoLevel} max={level.needed} variant="xp" label="XP toward next level" />
          <span className="label">
            {level.intoLevel} / {level.needed} XP
          </span>
        </div>
      </section>

      <div className="dash-grid">
        <section className="card stack" aria-labelledby="missions-h">
          <div className="section-title">
            <h2 id="missions-h">Today's missions</h2>
            <span className="text-faint small">New missions each day</span>
          </div>
          {!missions || missions.length === 0 ? (
            <p className="text-soft">Missions are being prepared…</p>
          ) : (
            <ul className="mission-list">
              {missions.map((m) => {
                const def = MISSIONS.find((d) => d.id === m.missionId);
                const done = Boolean(m.completedAt);
                return (
                  <li key={m.id} className={done ? 'done' : ''}>
                    <div className="mission-head">
                      <strong>{def?.title ?? m.missionId}</strong>
                      {done ? (
                        <Seal size={34} label="Mission complete" />
                      ) : (
                        <span className="small text-soft">
                          {Math.min(m.progress, m.target)}/{m.target}
                        </span>
                      )}
                    </div>
                    {def && <p className="small text-soft">{def.description}</p>}
                    {!done && <ProgressBar value={m.progress} max={m.target} label={`${def?.title ?? 'Mission'} progress`} />}
                    {def && (
                      <span className="small text-faint">
                        Reward: {def.reward.xp} XP{def.reward.coins ? `, ${def.reward.coins} coins` : ''}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card stack" aria-labelledby="quick-h">
          <h2 id="quick-h" style={{ fontSize: 'var(--step-1)' }}>
            Practice
          </h2>
          <nav className="quick-links">
            <Link to="/practice/revision" className="quick-link">
              <Icon name="replay" />
              <span>
                <strong>Revision</strong>
                <span className="small text-soft">{stats.reviewsDue > 0 ? `${stats.reviewsDue} characters are due` : 'Nothing due right now'}</span>
              </span>
            </Link>
            <Link to="/chart" className="quick-link">
              <Icon name="chart" />
              <span>
                <strong>Hiragana chart</strong>
                <span className="small text-soft">See every character and your progress</span>
              </span>
            </Link>
            <Link to="/writing" className="quick-link">
              <Icon name="brush" />
              <span>
                <strong>Writing practice</strong>
                <span className="small text-soft">Trace and write characters (optional)</span>
              </span>
            </Link>
            <Link to="/adventure" className="quick-link">
              <Icon name="map" />
              <span>
                <strong>Adventure map</strong>
                <span className="small text-soft">{chapter ? `Now exploring ${chapter.region}` : 'Your journey'}</span>
              </span>
            </Link>
          </nav>
        </section>

        <section className="card stack" aria-labelledby="recent-h">
          <h2 id="recent-h" style={{ fontSize: 'var(--step-1)' }}>
            Recent activity
          </h2>
          {!activity || activity.length === 0 ? (
            <p className="text-soft">Your lessons and practice sessions will appear here.</p>
          ) : (
            <ul className="activity-list">
              {activity.map((a) => (
                <li key={a.id}>
                  <span>{a.label}</span>
                  <span className="small text-faint">
                    {new Date(a.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    {a.activeMs > 0 ? ` · ${formatDuration(a.activeMs)}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
