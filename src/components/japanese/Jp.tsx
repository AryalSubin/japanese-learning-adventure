import { useState, type ReactNode } from 'react';
import type { JpMarkup } from '../../types/curriculum';
import { jpPlain, jpRomaji, parseJp, rubySegments, type JpToken } from '../../utils/furigana';
import { isKanji } from '../../utils/kana';
import './japanese.css';

export type FuriganaMode = 'all' | 'unknown' | 'none';

interface JpProps {
  text: JpMarkup;
  furigana?: FuriganaMode;
  /** Kanji the learner knows (used by furigana="unknown"). */
  knownKanji?: ReadonlySet<string>;
  /** Show a space between words, as beginner readers do. */
  spaced?: boolean;
  className?: string;
  /** Render a token differently (e.g. highlight a mistake). */
  decorate?: (token: JpToken, index: number, node: ReactNode) => ReactNode;
  /** Make tokens tappable (e.g. "find the mistake"). */
  onToken?: (token: JpToken, index: number) => void;
  tokenLabel?: (token: JpToken, index: number) => string;
}

/** One token with furigana over its kanji only. */
export function JpWord({ token, furigana = 'all', knownKanji }: { token: JpToken; furigana?: FuriganaMode; knownKanji?: ReadonlySet<string> }) {
  if (furigana === 'none' || token.surface === token.reading) return <>{token.surface}</>;
  const segments = rubySegments(token.surface, token.reading);
  return (
    <>
      {segments.map((seg, i) => {
        const showRt = seg.rt && (furigana === 'all' || [...seg.text].some((ch) => isKanji(ch) && !knownKanji?.has(ch)));
        return showRt ? (
          <ruby key={i}>
            {seg.text}
            <rp>(</rp>
            <rt>{seg.rt}</rt>
            <rp>)</rp>
          </ruby>
        ) : (
          <span key={i}>{seg.text}</span>
        );
      })}
    </>
  );
}

/**
 * Renders learner markup as Japanese text with optional furigana and word
 * spacing. Screen readers get the plain sentence; spacing is visual only.
 */
export function Jp({ text, furigana = 'all', knownKanji, spaced = true, className, decorate, onToken, tokenLabel }: JpProps) {
  const tokens = parseJp(text);
  return (
    <span className={`jp ${spaced ? 'jp-spaced' : ''} ${className ?? ''}`} lang="ja">
      {tokens.map((t, i) => {
        const inner = <JpWord token={t} furigana={furigana} {...(knownKanji ? { knownKanji } : {})} />;
        const node = onToken && t.kind !== 'punct' ? (
          <button key={i} type="button" className={`jp-token jp-${t.kind} jp-tap`} onClick={() => onToken(t, i)} aria-label={tokenLabel?.(t, i) ?? t.surface}>
            {inner}
          </button>
        ) : (
          <span key={i} className={`jp-token jp-${t.kind}`}>
            {inner}
          </span>
        );
        return decorate ? <span key={i} className="jp-deco">{decorate(t, i, node)}</span> : node;
      })}
    </span>
  );
}

/** A sentence with optional romaji and translation lines, each independently shown, tapped open, or hidden. */
export function JpSentence({
  text,
  en,
  romaji = 'show',
  translation = 'show',
  furigana = 'all',
  knownKanji,
  spaced = true,
  answered = true,
  size = 'md',
}: {
  text: JpMarkup;
  en?: string | undefined;
  romaji?: 'show' | 'tap' | 'hide';
  translation?: 'show' | 'tap' | 'after';
  furigana?: FuriganaMode;
  knownKanji?: ReadonlySet<string> | undefined;
  spaced?: boolean;
  /** For translation="after": whether the related question has been answered. */
  answered?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [showRomaji, setShowRomaji] = useState(false);
  const [showEn, setShowEn] = useState(false);
  const romajiVisible = romaji === 'show' || (romaji === 'tap' && showRomaji);
  const enVisible = en && (translation === 'show' || (translation === 'tap' && showEn) || (translation === 'after' && answered));
  return (
    <span className={`jp-sentence jp-${size}`}>
      <span className="visually-hidden">{jpPlain(text)}</span>
      <span aria-hidden="true">
        <Jp text={text} furigana={furigana} spaced={spaced} {...(knownKanji ? { knownKanji } : {})} />
      </span>
      {romajiVisible && <span className="jp-romaji romaji">{jpRomaji(text)}</span>}
      {(romaji === 'tap' && !showRomaji) || (en && translation === 'tap' && !showEn) ? (
        <span className="jp-reveal-row">
          {romaji === 'tap' && !showRomaji && (
            <button type="button" className="romaji-reveal" onClick={() => setShowRomaji(true)}>
              romaji
            </button>
          )}
          {en && translation === 'tap' && !showEn && (
            <button type="button" className="romaji-reveal" onClick={() => setShowEn(true)}>
              English
            </button>
          )}
        </span>
      ) : null}
      {enVisible && <span className="jp-en">{en}</span>}
    </span>
  );
}
