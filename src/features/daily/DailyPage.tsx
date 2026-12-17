import { Link } from 'react-router';
import { settingsRepository } from '../../database/repositories/gameRepository';
import { getActiveProfileId } from '../../database/init';
import { useSettings } from '../../hooks/useLiveData';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { DAILY_REWARD, skipDailyStep, startDailySession } from '../../services/dailyService';
import { Icon } from '../../components/shared/Icon';
import { STEP_META } from './stepMeta';
import { Loading, PageHeader, ProgressBar, Seal } from '../../components/shared/Bits';
import { useDaily } from './useDaily';
import './daily.css';


const MINUTES = [10, 15, 20] as const;

export default function DailyPage() {
  const { loaded, session, steps, complete } = useDaily();
  const settings = useSettings();
  const begin = useAsyncAction(async () => {
    await startDailySession(steps);
  });

  if (!loaded) return <Loading />;
  const total = steps.reduce((m, s) => m + (s.minutes ?? 0), 0);
  const required = steps.filter((s) => !s.optional);
  const finished = steps.filter((s) => s.status !== 'todo').length;
  const nextIndex = steps.findIndex((s) => s.status === 'todo');

  return (
    <div className="page daily-page">
      <PageHeader title="Daily session" ja="きょうのれんしゅう">
        A short, balanced session: a little review, something new, a sentence and a conversation. Skip anything you like.
      </PageHeader>

      {steps.length === 0 ? (
        <section className="panel stack">
          <strong>Start with your first lesson.</strong>
          <p className="text-soft">Daily sessions mix review, new material and reading once you have learned a few characters.</p>
          <Link to="/learn" className="btn btn-primary btn-lg" style={{ alignSelf: 'start' }}>
            Go to lessons
          </Link>
        </section>
      ) : (
        <>
          <section className="panel daily-summary">
            {complete ? (
              <div className="row">
                <Seal size={64} stamped label="Daily session complete" />
                <div className="stack" style={{ gap: 4 }}>
                  <strong>Today’s session is done. おつかれさま！</strong>
                  <span className="small text-soft">Come back tomorrow for a fresh plan. You can still finish the optional steps.</span>
                </div>
              </div>
            ) : session ? (
              <div className="stack" style={{ gap: 'var(--s-2)', flex: 1 }}>
                <strong>
                  {finished} of {steps.length} steps
                </strong>
                <ProgressBar value={finished} max={steps.length} label="Daily session progress" />
                <span className="small text-soft">Steps tick themselves off when you finish them. Completing the session earns {DAILY_REWARD.xp} XP and {DAILY_REWARD.coins} coins.</span>
              </div>
            ) : (
              <div className="stack" style={{ gap: 'var(--s-2)', flex: 1 }}>
                <strong>
                  Today’s plan · about {total} minutes · {required.length} {required.length === 1 ? "step" : "steps"}
                </strong>
                <div className="row" role="group" aria-label="Session length">
                  <span className="small text-soft">Length:</span>
                  {MINUTES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`chip-toggle ${settings.dailyMinutes === m ? 'is-on' : ''}`}
                      aria-pressed={settings.dailyMinutes === m}
                      onClick={() => void settingsRepository.update(getActiveProfileId(), { dailyMinutes: m })}
                    >
                      {m} min
                    </button>
                  ))}
                </div>
              </div>
            )}
            {!session && (
              <button type="button" className="btn btn-primary btn-lg" onClick={() => void begin.run()} disabled={begin.pending}>
                <Icon name="play" size={18} /> Start today’s session
              </button>
            )}
          </section>

          <ol className="daily-steps">
            {steps.map((s, i) => {
              const meta = STEP_META[s.kind];
              const isNext = session && i === nextIndex;
              return (
                <li key={`${s.kind}-${i}`} className={`daily-step is-${s.status} ${isNext ? 'is-next' : ''}`}>
                  <span className="daily-step-icon" aria-hidden="true">
                    <Icon name={s.status === 'done' ? 'check' : meta.icon} size={20} />
                  </span>
                  <div className="daily-step-body">
                    <span className="small text-soft">
                      {meta.label}
                      {s.minutes ? ` · ~${s.minutes} min` : ''}
                      {s.optional ? ' · optional' : ''}
                    </span>
                    <strong>{s.title}</strong>
                    {s.detail && <span className="small text-soft">{s.detail}</span>}
                  </div>
                  <div className="daily-step-actions">
                    {s.status === 'done' && <span className="chip chip-matcha">Done</span>}
                    {s.status === 'skipped' && <span className="chip">Skipped</span>}
                    {s.status === 'todo' && session && s.to && (
                      <>
                        <Link to={s.to} className={`btn ${isNext ? 'btn-primary' : 'btn-secondary'} btn-sm`}>
                          Start
                        </Link>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void skipDailyStep(session.id, i)}>
                          Skip
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}
