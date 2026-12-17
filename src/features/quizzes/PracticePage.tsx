import { useState } from 'react';
import { Link } from 'react-router';
import { loadSessionLength, saveSessionLength, SESSION_LENGTHS } from '../../services/recentItems';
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
  { mode: 'today', title: "Today's mix", ja: 'きょう', description: 'Warm up on kana, read words (new and due first), then try listening and loanword questions.', icon: 'sparkle' },
  { mode: 'revision', title: 'Revision', ja: 'ふくしゅう', description: 'Characters due for review, chosen by spaced repetition.', icon: 'replay' },
  { mode: 'mistakes', title: 'Mistake revision', ja: 'まちがい', description: 'Focus on the characters you get wrong most often.', icon: 'eye' },
  { mode: 'mixed', title: 'Mixed practice', ja: 'まぜる', description: 'Every question type, using everything you have learned.', icon: 'practice' },
];

const DRILLS: ModeCard[] = [
  { mode: 'recognition', title: 'Recognition', ja: 'よむ', description: 'See a character, choose its romaji.', icon: 'learn' },
  { mode: 'reverse', title: 'Reverse', ja: 'さがす', description: 'See romaji, find the character.', icon: 'chart' },
  { mode: 'vocabulary', title: 'Vocabulary', ja: 'ことば', description: 'Words you can read: choose the meaning.', icon: 'collection' },
  { mode: 'garden', title: 'Word garden', ja: 'ことばのにわ', description: 'Words you can read but have not practised yet come first.', icon: 'collection' },
  { mode: 'loanword', title: 'Loanword detective', ja: 'がいらいご', description: 'Read ★ words like ぱすた and ほてる, then name them in English.', icon: 'eye' },
  { mode: 'listen', title: 'Listening', ja: 'きく', description: 'Hear a word, pick how it is written.', icon: 'speaker' },
  { mode: 'reading', title: 'Reading', ja: 'どっかい', description: 'Read words and short phrases aloud in your head, then pick the reading.', icon: 'learn' },
  { mode: 'recognition', title: 'Romaji-free', ja: 'ひらがな だけ', description: 'Recognition without romaji hints. Help stays one tap away.', icon: 'eye', query: '?nohints=1' },
];

const SCRIPTS: ModeCard[] = [
  { mode: 'katakana', title: 'Katakana', ja: 'カタカナ', description: 'The katakana you have learned, both directions.', icon: 'learn' },
  { mode: 'kanji', title: 'Kanji', ja: 'かんじ', description: 'Meanings and readings of the kanji you have studied.', icon: 'brush' },
];

const CHALLENGES: ModeCard[] = [
  { mode: 'speed', title: 'Speed challenge', ja: 'はやい', description: '60 seconds. How many can you get right? Optional and never affects progress.', icon: 'timer' },
  { mode: 'perfect', title: 'Perfect streak', ja: 'れんぞく', description: 'Keep going until your first mistake.', icon: 'star' },
];

export default function PracticePage() {
  const stats = useLearnerStats();
  const [length, setLength] = useState(loadSessionLength);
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
        <div className="segmented" role="group" aria-label="Questions per session">
          {SESSION_LENGTHS.map((n) => (
            <button
              key={n}
              type="button"
              className={n === length ? 'active' : ''}
              aria-pressed={n === length}
              onClick={() => {
                setLength(n);
                saveSessionLength(n);
              }}
            >
              {n} questions
            </button>
          ))}
        </div>
      </section>
      <section className="practice-section">
        <h2>Keep it fresh</h2>
        <div className="mode-grid">{CORE.map((m) => card(m, m.mode === 'revision' && stats.reviewsDue > 0 ? `${stats.reviewsDue} due` : undefined))}</div>
      </section>
      <section className="practice-section">
        <h2>Drills</h2>
        <div className="mode-grid">
          {DRILLS.map((m) =>
            card(m, (m.mode === 'vocabulary' || m.mode === 'reading' || m.mode === 'garden' || m.mode === 'listen') && stats.readableWordIds.length > 0 ? `${stats.readableWordIds.length} words` : undefined),
          )}
        </div>
      </section>
      {(stats.katakanaLearned > 0 || stats.kanjiLearned > 0) && (
        <section className="practice-section">
          <h2>Katakana &amp; kanji</h2>
          <div className="mode-grid">
            {SCRIPTS.filter((m) => (m.mode === 'katakana' ? stats.katakanaLearned > 0 : stats.kanjiLearned > 0)).map((m) =>
              card(m, m.mode === 'katakana' ? `${stats.katakanaLearned} learned` : `${stats.kanjiLearned} learned`),
            )}
          </div>
        </section>
      )}
      <section className="practice-section">
        <h2>More ways to practise</h2>
        <div className="mode-grid">
          <Link to="/flashcards" className="mode-card">
            <span className="mode-icon" aria-hidden="true">
              <Icon name="cards" />
            </span>
            <span className="mode-text">
              <span className="mode-title">
                <strong>Flashcards</strong>
                <span className="kana small text-soft" lang="ja">
                  カード
                </span>
              </span>
              <span className="small text-soft">Seven card modes, 20 topics, spaced review.</span>
            </span>
          </Link>
          <Link to="/read" className="mode-card">
            <span className="mode-icon" aria-hidden="true">
              <Icon name="chat" />
            </span>
            <span className="mode-text">
              <span className="mode-title">
                <strong>Conversations</strong>
                <span className="kana small text-soft" lang="ja">
                  よむ
                </span>
              </span>
              <span className="small text-soft">Read everyday dialogues and answer questions.</span>
            </span>
          </Link>
          <Link to="/daily" className="mode-card">
            <span className="mode-icon" aria-hidden="true">
              <Icon name="sun" />
            </span>
            <span className="mode-text">
              <span className="mode-title">
                <strong>Daily session</strong>
                <span className="kana small text-soft" lang="ja">
                  まいにち
                </span>
              </span>
              <span className="small text-soft">A balanced 10–20 minute plan for today.</span>
            </span>
          </Link>
        </div>
      </section>
      <section className="practice-section">
        <h2>Challenges</h2>
        <div className="mode-grid">{CHALLENGES.map((m) => card(m))}</div>
      </section>
    </div>
  );
}
