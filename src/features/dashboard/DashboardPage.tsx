import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router';
import { useActiveCompanion, useCompletedLessons, useGameState, useLearnerStats, useLevel, useSettings, useTodayMissions } from '../../hooks/useLiveData';
import { useReading, useSkillProgress } from '../../hooks/useReading';
import { recommendedLesson, recommendedLessonIn, trackPrerequisites } from '../../services/progression';
import { getChapter, getItem, getModuleForLesson, LESSONS_IN_ORDER, MODULES, KANJI_ITEMS } from '../../curriculum/registry';
import { TRACK_JA, TRACK_ORDER } from '../../curriculum/tracks';
import { CONVERSATIONS } from '../../curriculum/conversations/data';
import { GRAMMAR_POINTS } from '../../curriculum/grammar/points';
import { ensureDailyMissions } from '../../game/missions/missionService';
import { MISSIONS } from '../../game/missions/definitions';
import { friendshipProgress, getCompanion, pickLine } from '../../game/companions/definitions';
import { getActiveProfileId } from '../../database/init';
import { toLocalDateKey } from '../../utils/date';
import { bucketFor } from '../../services/srs';
import { petChallengeMode } from '../../services/dailyService';
import { STAGE_INFO } from '../../services/stageService';
import { CompanionScene } from '../../components/companion/CompanionScene';
import { CompanionAvatar } from '../../components/companion/CompanionAvatar';
import { PetBubble } from '../pets/PetBubble';
import { Icon } from '../../components/shared/Icon';
import { Loading, ProgressBar, Seal } from '../../components/shared/Bits';
import { useDaily } from '../daily/useDaily';
import { STEP_META } from '../daily/stepMeta';
import { useFeatures } from '../../hooks/useFeatures';
import { getSection } from '../../app/features';
import { InkBubbles } from '../../motion/InkBubbles';
import { gsap, motionLevel, useGSAP } from '../../motion/gsap';
import './dashboard.css';
import { usePageRevealed } from '../../motion/InkCurtain';
import { useMasonry } from '../../motion/useMasonry';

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
  const companion = useActiveCompanion();
  const settings = useSettings();
  const features = useFeatures();
  const heroRef = useRef<HTMLElement>(null);
  const ready = Boolean(completed && stats && game && level);
  const revealed = usePageRevealed();
  const gridRef = useRef<HTMLDivElement>(null);
  useMasonry(gridRef, ready);

  // The lesson's first characters are dealt onto the table like cards.
  useGSAP(
    () => {
      if (!ready || !revealed || motionLevel() === 'minimal') return;
      const tiles = heroRef.current?.querySelectorAll('.dash-preview-kana');
      if (!tiles?.length) return;
      if (motionLevel() === 'reduced') {
        gsap.fromTo(tiles, { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.04 });
        return;
      }
      gsap.fromTo(tiles, { y: 26, x: -18, rotate: () => gsap.utils.random(-14, 14), opacity: 0, scale: 0.86 }, { y: 0, x: 0, rotate: 0, opacity: 1, scale: 1, duration: 0.8, stagger: 0.07, ease: 'expo.out', delay: 0.25, clearProps: 'transform,opacity' });
    },
    { dependencies: [ready, revealed], scope: heroRef },
  );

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
  const chapter = next ? getChapter(next.chapterId) : undefined;
  const track = next ? getModuleForLesson(next.id) : undefined;
  const lessonsDone = LESSONS_IN_ORDER.filter((l) => completed.has(l.id)).length;
  const preview = next
    ? next.itemIds
        .slice(0, 5)
        .map((id) => getItem(id))
        .filter((i) => i !== undefined)
    : [];
  const isFresh = lessonsDone === 0;
  const has = (id: Parameters<typeof features.unlocked.has>[0]) => features.unlocked.has(id);
  const trackOpen = (id: string) => trackPrerequisites(id, completed).length === 0;
  const openTracks = TRACK_ORDER.filter(trackOpen).length;

  return (
    <div className="page dashboard">
      <section className="dash-hero" ref={heroRef}>
        <InkBubbles />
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
                {track?.trackLabel ?? track?.title} · {chapter?.title}
                {next.summary ? ` · ${next.summary}` : ''}
              </p>
              {preview.length > 0 && (
                <div className="dash-preview" aria-label="Characters in this lesson">
                  {preview.map((item) => (
                    <span key={item.id} className="dash-preview-kana kana" lang="ja">
                      {item.kind === 'word' ? item.kana.slice(0, 2) : item.kana}
                    </span>
                  ))}
                </div>
              )}
              <div className="row">
                <Link to={`/learn/${next.id}`} className="btn btn-primary btn-lg">
                  <Icon name="play" size={18} />
                  {isFresh ? 'Start lesson 1' : 'Continue learning'}
                </Link>
                {stats.reviewsDue > 0 && has('flashcards') && (
                  <Link to="/flashcards?due=1" className="btn btn-secondary btn-lg">
                    Review {stats.reviewsDue} due
                  </Link>
                )}
              </div>
            </>
          ) : (
            <>
              <h1 className="dash-title">Every lesson is complete.</h1>
              <p className="text-soft">Keep your memory fresh with flashcards and conversations.</p>
              <div className="row">
                <Link to="/flashcards" className="btn btn-primary btn-lg">
                  Flashcards {stats.reviewsDue > 0 ? `· ${stats.reviewsDue} due` : ''}
                </Link>
                <Link to="/read" className="btn btn-secondary btn-lg">
                  Read a conversation
                </Link>
              </div>
            </>
          )}
        </div>
        <div className="dash-scene">
          <CompanionScene height={300} greeting={companionLine} />
        </div>
      </section>

      {!isFresh && (
      <section className="dash-stats" aria-label="Script mastery">
        <div className="stat">
          <span className="value">
            {stats.basicKanaLearned}
            <span className="text-faint" style={{ fontSize: 'var(--step-1)' }}>
              /46
            </span>
          </span>
          <ProgressBar value={stats.basicKanaLearned} max={46} label="Hiragana" />
          <span className="label">Basic hiragana learned</span>
        </div>
        {(trackOpen('katakana') || stats.basicKatakanaLearned > 0) && (
        <div className="stat">
          <span className="value">
            {stats.basicKatakanaLearned}
            <span className="text-faint" style={{ fontSize: 'var(--step-1)' }}>
              /46
            </span>
          </span>
          <ProgressBar value={stats.basicKatakanaLearned} max={46} label="Katakana" />
          <span className="label">Basic katakana learned</span>
        </div>
        )}
        {(trackOpen('kanji') || stats.kanjiLearned > 0) && (
        <div className="stat">
          <span className="value">
            {stats.kanjiLearned}
            <span className="text-faint" style={{ fontSize: 'var(--step-1)' }}>
              /{KANJI_ITEMS.length}
            </span>
          </span>
          <ProgressBar value={stats.kanjiLearned} max={KANJI_ITEMS.length} label="Kanji" />
          <span className="label">Kanji learned</span>
        </div>
        )}
        <div className="stat">
          <span className="value dash-streak">
            <Icon name="flame" size={22} />
            {game.streakCurrent}
          </span>
          <span className="label">
            Day streak{game.streakFreezes > 0 ? ` · ${game.streakFreezes} freeze${game.streakFreezes > 1 ? 's' : ''}` : ''} · Lv {level.level}
          </span>
        </div>
      </section>
      )}

      <div className="dash-grid masonry" ref={gridRef}>
        {has('daily') && <DailyCard />}
        {features.next && <ComingUpCard next={features.next} lessonsDone={features.lessonsCompleted} />}
        {openTracks > 1 && <TracksCard completed={completed} />}
        {stats.wordsLearned > 0 && <VocabularyCard />}
        {has('read') && <ReadingCard />}
        {settings.petEnabled && has('pets') && <PetCard />}
        {!isFresh && <MissionsCard />}
      </div>
    </div>
  );
}

/** What opens next, so the learner knows something is coming and where. */
function ComingUpCard({ next, lessonsDone }: { next: NonNullable<ReturnType<typeof useFeatures>['next']>; lessonsDone: number }) {
  const left = next.at - lessonsDone;
  const names = next.features.map((f) => f.label);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  return (
    <section className="card stack dash-coming" aria-labelledby="coming-h">
      <div className="section-title">
        <h2 id="coming-h">Coming up</h2>
        <span className="small text-faint">
          {left} lesson{left === 1 ? '' : 's'} to go
        </span>
      </div>
      <ul className="dash-coming-list">
        {next.features.map((f) => (
          <li key={f.id}>
            <span className="dash-coming-icon">
              <Icon name={f.icon} size={22} />
              <span className="dash-coming-lock">
                <Icon name="lock" size={12} />
              </span>
            </span>
            <span className="stack" style={{ gap: 0 }}>
              <strong>{f.label}</strong>
              <span className="small text-soft">in {getSection(f.section).label}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="small text-soft">
        Finish {left === 1 ? 'one more lesson' : `${left} more lessons`} to open {list}.
      </p>
      <ProgressBar value={lessonsDone} max={next.at} label="Lessons until the next unlock" />
    </section>
  );
}

function DailyCard() {
  const { loaded, session, steps, complete } = useDaily();
  if (!loaded) return null;
  const done = steps.filter((s) => s.status !== 'todo').length;
  const nextStep = steps.find((s) => s.status === 'todo');
  const minutes = steps.reduce((m, s) => m + (s.minutes ?? 0), 0);
  return (
    <section className="card stack dash-daily" aria-labelledby="daily-h">
      <div className="section-title">
        <h2 id="daily-h">Daily practice</h2>
        <span className="kana small text-faint" lang="ja">
          きょう
        </span>
      </div>
      {steps.length === 0 ? (
        <p className="text-soft">Your daily plan starts after your first lesson.</p>
      ) : complete ? (
        <div className="row">
          <Seal size={44} stamped label="Daily session complete" />
          <span>Today’s session is done. See you tomorrow!</span>
        </div>
      ) : session ? (
        <>
          <ProgressBar value={done} max={steps.length} label="Daily session progress" />
          <span className="small text-soft">
            {done} of {steps.length} steps{nextStep ? ` · next: ${STEP_META[nextStep.kind].label.toLowerCase()}` : ''}
          </span>
          <Link to="/daily" className="btn btn-primary">
            Continue today’s session
          </Link>
        </>
      ) : (
        <>
          <ul className="dash-daily-steps" aria-label="Today’s plan">
            {steps.map((s, i) => (
              <li key={i} className="small">
                <Icon name={STEP_META[s.kind].icon} size={16} /> {STEP_META[s.kind].label}
                {s.optional ? <span className="text-faint"> (optional)</span> : null}
              </li>
            ))}
          </ul>
          <Link to="/daily" className="btn btn-primary">
            Start · about {minutes} min
          </Link>
        </>
      )}
    </section>
  );
}

function TracksCard({ completed }: { completed: ReadonlySet<string> }) {
  const tracks = TRACK_ORDER.map((id) => MODULES.find((m) => m.id === id)).filter((m) => m !== undefined);
  return (
    <section className="card stack" aria-labelledby="tracks-h">
      <div className="section-title">
        <h2 id="tracks-h">Continue learning</h2>
        <Link to="/learn" className="small">
          All lessons
        </Link>
      </div>
      <ul className="dash-tracks">
        {tracks.map((m) => {
          const lesson = recommendedLessonIn(m.id, completed);
          const prereq = trackPrerequisites(m.id, completed);
          const lessons = m.lessons;
          const done = lessons.filter((l) => completed.has(l.id)).length;
          return (
            <li key={m.id}>
              <Link to={lesson ? `/learn/${lesson.id}` : `/learn?track=${m.id}`} className={`dash-track ${lesson ? '' : 'is-idle'}`}>
                <span className="dash-track-ja kana" lang="ja" aria-hidden="true">
                  {TRACK_JA[m.id]}
                </span>
                <span className="dash-track-body">
                  <strong>{m.trackLabel ?? m.title}</strong>
                  <span className="small text-soft">
                    {lesson ? lesson.title : prereq.length > 0 ? `Opens after ${prereq[0]!.title}` : done === lessons.length ? 'Complete' : 'Finish the current lesson first'}
                  </span>
                </span>
                <span className="small text-faint">
                  {done}/{lessons.length}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function VocabularyCard() {
  const stats = useLearnerStats();
  if (!stats) return null;
  const now = Date.now();
  const counts = { learning: 0, reviewing: 0, mastered: 0, due: 0 };
  for (const [id, s] of stats.itemStats) {
    if (s.box === undefined || getItem(id)?.kind !== 'word') continue;
    const b = bucketFor(s.box);
    if (b !== 'new') counts[b]++;
    if (s.dueAt !== undefined && s.dueAt <= now) counts.due++;
  }
  return (
    <section className="card stack" aria-labelledby="vocab-h">
      <div className="section-title">
        <h2 id="vocab-h">Vocabulary</h2>
        <Link to="/flashcards" className="small">
          Flashcards
        </Link>
      </div>
      <dl className="dash-numbers">
        <div>
          <dt>Learned</dt>
          <dd>{stats.wordsLearned}</dd>
        </div>
        <div>
          <dt>Reviewing</dt>
          <dd>{counts.learning + counts.reviewing}</dd>
        </div>
        <div>
          <dt>Due now</dt>
          <dd className={counts.due > 0 ? 'is-due' : ''}>{counts.due}</dd>
        </div>
        <div>
          <dt>Mastered</dt>
          <dd>{counts.mastered}</dd>
        </div>
      </dl>
    </section>
  );
}

function ReadingCard() {
  const convos = useSkillProgress('conversation');
  const completed = useCompletedLessons();
  const { stage } = useReading();
  if (!convos || !completed) return null;
  const cleared = convos.filter((c) => c.completedAt).length;
  const grammarDone = GRAMMAR_POINTS.filter((g) => completed.has(`gr-${g.id.slice(2)}`)).length;
  const nextConvo = CONVERSATIONS.find((c) => !convos.some((p) => p.skillId === c.id && p.completedAt));
  return (
    <section className="card stack" aria-labelledby="reading-h">
      <div className="section-title">
        <h2 id="reading-h">Reading &amp; grammar</h2>
        <span className="chip" title={STAGE_INFO[stage].description}>
          Stage {stage}
        </span>
      </div>
      <div className="stack" style={{ gap: 'var(--s-1)' }}>
        <span className="small">
          Conversations: {cleared}/{CONVERSATIONS.length}
        </span>
        <ProgressBar value={cleared} max={CONVERSATIONS.length} label="Conversations cleared" />
      </div>
      <div className="stack" style={{ gap: 'var(--s-1)' }}>
        <span className="small">
          Grammar patterns: {grammarDone}/{GRAMMAR_POINTS.length}
        </span>
        <ProgressBar value={grammarDone} max={GRAMMAR_POINTS.length} label="Grammar lessons completed" />
      </div>
      {nextConvo && (
        <Link to={`/read/${nextConvo.id}`} className="btn btn-secondary">
          Read: {nextConvo.title}
        </Link>
      )}
    </section>
  );
}

function PetCard() {
  const companion = useActiveCompanion();
  const stats = useLearnerStats();
  const def = companion ? getCompanion(companion.companionId) : undefined;
  const line = useMemo(() => (def && companion ? pickLine(def.lines.challengeIntro, friendshipProgress(companion.affection).level) : undefined), [def, companion]);
  if (!companion || !def || !stats) return null;
  const f = friendshipProgress(companion.affection);
  const learned = stats.kanaLearned + stats.wordsLearned;
  const mode = petChallengeMode(def.challenge, stats.kanjiLearned);
  return (
    <section className="card stack dash-pet" aria-labelledby="pet-h">
      <div className="section-title">
        <h2 id="pet-h">Your pet</h2>
        <Link to="/collection" className="small">
          All pets
        </Link>
      </div>
      <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <CompanionAvatar companionId={companion.companionId} outfitId={companion.outfitId} accessoryId={companion.accessoryId} size={84} />
        <div className="stack" style={{ gap: 'var(--s-1)', minWidth: 0, flex: 1 }}>
          <strong>
            {companion.nickname ?? def.name} <span className="small text-soft">· {def.personality}</span>
          </strong>
          <span className="small text-soft">
            {f.title}
            {f.next !== null ? ` · ${f.current}/${f.next} friendship` : ''}
          </span>
          {f.next !== null && <ProgressBar value={f.current} max={f.next} label="Friendship" />}
        </div>
      </div>
      {learned >= 5 && line ? (
        <>
          <div className="dash-pet-line">
            <PetBubble line={line} />
          </div>
          <Link to={`/practice/${mode}`} className="btn btn-secondary">
            <Icon name="paw" size={16} /> Take {companion.nickname ?? def.name}’s challenge
          </Link>
        </>
      ) : (
        <p className="small text-soft">Learn a few characters and {companion.nickname ?? def.name} will start setting you little challenges.</p>
      )}
    </section>
  );
}

function MissionsCard() {
  const missions = useTodayMissions();
  return (
    <section className="card stack" aria-labelledby="missions-h">
      <div className="section-title">
        <h2 id="missions-h">Today's missions</h2>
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
                  <strong className="small">{def?.title ?? m.missionId}</strong>
                  {done ? (
                    <Seal size={30} label="Mission complete" />
                  ) : (
                    <span className="small text-soft">
                      {Math.min(m.progress, m.target)}/{m.target}
                    </span>
                  )}
                </div>
                {!done && <ProgressBar value={m.progress} max={m.target} label={`${def?.title ?? 'Mission'} progress`} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
