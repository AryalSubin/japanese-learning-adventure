import { useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import { useSpeak } from '../../hooks/useSpeech';
import { audioService } from '../../services/audioService';
import type { RomajiAssist } from '../../types/quiz';
import type { Rarity } from '../../types/game';

/** Plays Japanese pronunciation of `text`. */
export function SpeakButton({ text, label, size = 'md' }: { text: string; label?: string; size?: 'sm' | 'md' }) {
  const speak = useSpeak();
  const [speaking, setSpeaking] = useState(false);
  if (!text) return null;
  return (
    <button
      type="button"
      className={`icon-btn speak-btn ${speaking ? 'is-speaking' : ''}`}
      style={size === 'sm' ? { width: 36, height: 36 } : undefined}
      aria-label={label ?? `Play pronunciation of ${text}`}
      onClick={async () => {
        audioService.unlock();
        setSpeaking(true);
        await speak(text);
        setSpeaking(false);
      }}
    >
      <Icon name="speaker" size={size === 'sm' ? 18 : 20} />
    </button>
  );
}

/**
 * Romaji that respects the learner's assistance level: always visible
 * ("full"), tap to reveal ("hint"), or hidden behind an explicit
 * "Show romaji" button ("none"). Help is always one tap away.
 */
export function RomajiText({ romaji, assist, className }: { romaji: string; assist: RomajiAssist; className?: string }) {
  const [revealed, setRevealed] = useState(false);
  if (assist === 'full' || revealed) return <span className={`romaji ${className ?? ''}`}>{romaji}</span>;
  return (
    <button type="button" className="romaji-reveal" onClick={() => setRevealed(true)} aria-label="Show romaji">
      {assist === 'hint' ? '· · ·' : 'Show romaji'}
    </button>
  );
}

/** Hanko-style completion stamp. Text is hiragana the learner can read. */
export function Seal({ text = 'できた', size = 44, round = false, stamped = false, label }: { text?: string; size?: number; round?: boolean; stamped?: boolean; label?: string }) {
  return (
    <span
      className={`seal ${round ? 'round' : ''} ${stamped ? 'stamped' : ''}`}
      style={{ ['--seal-size' as string]: `${size}px` }}
      role="img"
      aria-label={label ?? 'Completed'}
    >
      <span lang="ja">{text}</span>
    </span>
  );
}

export function ProgressBar({ value, max = 1, variant, label }: { value: number; max?: number; variant?: 'xp' | 'shu'; label: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(max, 1e-9)) * 100));
  return (
    <div className={`progress ${variant ?? ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function RarityLabel({ rarity }: { rarity: Rarity }) {
  return <span className={`rarity rarity-${rarity}`}>{rarity[0]!.toUpperCase() + rarity.slice(1)}</span>;
}

export function Coins({ amount, className }: { amount: number; className?: string }) {
  return (
    <span className={`coin ${className ?? ''}`} aria-label={`${amount} coins`}>
      {amount.toLocaleString()}
    </span>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <strong style={{ color: 'var(--text)' }}>{title}</strong>
      {children}
      {action}
    </div>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="loading-mark kana" aria-hidden="true">
        あ
      </span>
      <span>{label}</span>
    </div>
  );
}

export function PageHeader({ title, ja, children }: { title: string; ja?: string; children?: ReactNode }) {
  return (
    <header className="page-header">
      <h1>
        <span className="page-title-text">{title}</span>
        {ja && (
          <span className="ja-sub" lang="ja">
            <span className="visually-hidden">{ja}</span>
            <span aria-hidden="true">
              {[...ja].map((ch, i) => (
                <span key={i} className="ja-char">
                  {ch}
                </span>
              ))}
            </span>
          </span>
        )}
      </h1>
      {children && <p>{children}</p>}
    </header>
  );
}
