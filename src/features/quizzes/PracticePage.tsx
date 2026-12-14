import { Link } from 'react-router';
import { useLearnerStats } from '../../hooks/useLiveData';
import { Icon, type IconName } from '../../components/shared/Icon';
import { Loading, PageHeader } from '../../components/shared/Bits';
import type { PracticeMode } from '../../types/quiz';
import './quiz.css';

interface ModeCard {
  mode: PracticeMode;
  title: string;
  ja: string;
  description: string;
  icon: IconName;
  query?: string;
}

const CORE: ModeCard[] = [
  { mode: 'revision', title: 'Revision', ja: 'ふくしゅう', description: 'Characters due for review, chosen by spaced repetition.', icon: 'replay' },
  { mode: 'mistakes', title: 'Mistake revision', ja: 'まちがい', description: 'Focus on the characters you get wrong most often.', icon: 'eye' },
  { mode: 'mixed', title: 'Mixed practice', ja: 'まぜる', description: 'Every question type, using everything you have learned.', icon: 'practice' },
];

const DRILLS: ModeCard[] = [
  { mode: 'recognition', title: 'Recognition', ja: 'よむ', description: 'See a character, choose its romaji.', icon: 'learn' },
  { mode: 'reverse', title: 'Reverse', ja: 'さがす', description: 'See romaji, find the character.', icon: 'chart' },
  { mode: 'vocabulary', title: 'Vocabulary', ja: 'ことば', description: 'Words you can read: choose the meaning.', icon: 'collection' },
  { mode: 'reading', title: 'Reading', ja: 'どっかい', description: 'Read words and short phrases aloud in your head, then pick the reading.', icon: 'learn' },
  { mode: 'recognition', title: 'Romaji-free', ja: 'ひらがな だけ', description: 'Recognition without romaji hints. Help stays one tap away.', icon: 'eye', query: '?nohints=1' },
];

const CHALLENGES: ModeCard[] = [
  { mode: 'speed', title: 'Speed challenge', ja: 'はやい', description: '60 seconds. How many can you get right? Optional and never affects progress.', icon: 'timer' },
  { mode: 'perfect', title: 'Perfect streak', ja: 'れんぞく', description: 'Keep going until your first mistake.', icon: 'star' },
];

export default function PracticePage() {
  const stats = useLearnerStats();
  if (!stats) return <Loading />;
  const nothingLearned = stats.learnedItemIds.size === 0;

  const card = (m: ModeCard, badge?: string) => (
    <Link key={m.title} to={`/practice/${m.mode}${m.query ?? ''}`} className="mode-card">
      <span className="mode-icon" aria-hidden="true">
        <Icon name={m.icon} />
      </span>
      <span className="mode-text">
        <span className="mode-title">
          <strong>{m.title}</strong>
          <span className="kana small text-soft" lang="ja">
            {m.ja}
          </span>
          {badge && <span className="chip chip-shu">{badge}</span>}
        </span>
        <span className="small text-soft">{m.description}</span>
      </span>
    </Link>
  );

  return (
    <div className="page">
      <PageHeader title="Practice" ja="れんしゅう">
        Practice uses only what you have already learned. Revision keeps characters fresh. The challenges are optional.
      </PageHeader>
      {nothingLearned && (
        <div className="notice info" style={{ marginBottom: 'var(--s-5)' }}>
          <span>
            Practice opens up after your first lesson.{' '}
            <Link to="/learn" style={{ fontWeight: 700 }}>
              Start learning
            </Link>
          </span>
        </div>
      )}
      <section className="practice-section">
        <h2>Keep it fresh</h2>
        <div className="mode-grid">{CORE.map((m) => card(m, m.mode === 'revision' && stats.reviewsDue > 0 ? `${stats.reviewsDue} due` : undefined))}</div>
      </section>
      <section className="practice-section">
        <h2>Drills</h2>
        <div className="mode-grid">
          {DRILLS.map((m) =>
            card(m, (m.mode === 'vocabulary' || m.mode === 'reading') && stats.readableWordIds.length > 0 ? `${stats.readableWordIds.length} words` : undefined),
          )}
        </div>
      </section>
      <section className="practice-section">
        <h2>Challenges</h2>
        <div className="mode-grid">{CHALLENGES.map((m) => card(m))}</div>
      </section>
    </div>
  );
}
