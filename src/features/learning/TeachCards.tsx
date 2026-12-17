import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import type { KanaItem, KanjiItem, LearningItem, RuleSection, WordItem, ExampleWord } from '../../types/curriculum';
import { getItem, getKanaByChar, getKanjiByChar } from '../../curriculum/registry';
import { getKanjiComponents, hasStrokeTemplates } from '../writing/recognition/templates';
import { StrokeOrderAnimation } from '../writing/StrokeOrderAnimation';
import { StrokePlayer } from '../writing/StrokePlayer';
import { Jp, JpSentence } from '../../components/japanese/Jp';
import { useReading } from '../../hooks/useReading';
import { wordSurface } from '../../services/quizEngine';
import { kanaToRomaji } from '../../utils/kana';
import { jpReading } from '../../utils/furigana';
import { SpeakButton } from '../../components/shared/Bits';
import { Icon } from '../../components/shared/Icon';
import { characterReveal } from '../../components/shared/motionPresets';
import { useSpeak } from '../../hooks/useSpeech';
import { useSettings } from '../../hooks/useLiveData';
import { audioService } from '../../services/audioService';
import { shuffle } from '../../utils/random';
import './learning.css';

const GROUP_LABEL: Record<KanaItem['group'], string> = {
  basic: 'Basic character',
  dakuten: 'Voiced (dakuten ゛)',
  handakuten: 'Half-voiced (handakuten ゜)',
  yoon: 'Combination (yōon)',
  small: 'Small character',
  extended: 'Extended sound (foreign words)',
};

/** Speaks once when a teaching card appears, if the learner enabled auto-pronounce. */
function useAutoPronounce(text: string) {
  const settings = useSettings();
  const speak = useSpeak();
  useEffect(() => {
    if (!settings.autoPronounce || !text) return;
    const t = setTimeout(() => void speak(text), 450);
    return () => clearTimeout(t);
  }, [text, settings.autoPronounce, speak]);
}

export function ExampleList({ examples }: { examples: readonly ExampleWord[] }) {
  if (examples.length === 0) return null;
  return (
    <ul className="example-list">
      {examples.map((ex) => (
        <li key={ex.kana + ex.romaji}>
          <span className="kana example-kana" lang="ja">
            {ex.kana}
          </span>
          <span className="example-text">
            <span className="romaji">{ex.romaji}</span>
            <span className="text-soft">{ex.meaning}</span>
            {ex.note && <span className="small text-faint">{ex.note}</span>}
          </span>
          <SpeakButton text={ex.kana} size="sm" label={`Play ${ex.romaji}`} />
        </li>
      ))}
    </ul>
  );
}

/** A character introduction: reveal, sound, mnemonic, stroke order and examples. */
export function KanaCard({ item, previous }: { item: KanaItem; previous: readonly KanaItem[] }) {
  useAutoPronounce(item.speech ?? item.kana);
  const [showStrokes, setShowStrokes] = useState(false);
  const base = item.baseId ? getItem(item.baseId) : undefined;
  const confusables = (item.confusables ?? []).map((id) => getItem(id)).filter((i): i is LearningItem => Boolean(i));
  const canAnimate = hasStrokeTemplates(item.kana);

  return (
    <article className="teach-card" aria-labelledby={`teach-${item.id}`}>
      <div className="teach-visual">
        <motion.div className="teach-square grid-square" variants={characterReveal} initial="initial" animate="animate" key={item.id}>
          {showStrokes && canAnimate ? (
            <StrokeOrderAnimation character={item.kana} size={240} />
          ) : (
            <span className="kana-hero" lang="ja" id={`teach-${item.id}`}>
              {item.kana}
            </span>
          )}
        </motion.div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <SpeakButton text={item.speech ?? item.kana} />
          {canAnimate && (
            <button type="button" className="btn btn-ghost btn-sm" aria-pressed={showStrokes} onClick={() => setShowStrokes((s) => !s)}>
              {showStrokes ? 'Show character' : 'Stroke order'}
            </button>
          )}
          {canAnimate && (
            <Link className="btn btn-ghost btn-sm" to={`/writing/${encodeURIComponent(item.kana)}`} target="_blank" rel="noreferrer">
              Try writing
            </Link>
          )}
        </div>
      </div>

      <div className="teach-body">
        <div className="teach-reading">
          <span className="teach-romaji">{item.romaji}</span>
          <span className="chip">{GROUP_LABEL[item.group]}</span>
        </div>
        <p>{item.pronunciation}</p>

        {base && (
          <p className="notice info small">
            Built from <strong className="kana" lang="ja">{base.kana}</strong> ({base.romaji}) with a{' '}
            {item.group === 'handakuten' ? 'small circle (handakuten)' : item.group === 'dakuten' ? 'pair of marks (dakuten)' : 'small や, ゆ or よ'}.
          </p>
        )}

        {item.mnemonic && (
          <div className="mnemonic">
            <span className="mnemonic-emoji" aria-hidden="true">
              {item.mnemonic.emoji}
            </span>
            <div className="stack" style={{ gap: 4 }}>
              <strong>Memory hook</strong>
              <p>{item.mnemonic.story}</p>
              <p className="small text-soft">Shape: {item.mnemonic.shape}</p>
            </div>
          </div>
        )}

        {item.examples.length > 0 && (
          <div className="stack" style={{ gap: 'var(--s-2)' }}>
            <strong>Examples</strong>
            <ExampleList examples={item.examples} />
          </div>
        )}

        {confusables.length > 0 && (
          <p className="small text-soft">
            Don't mix it up with{' '}
            {confusables.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ', '}
                <span className="kana" lang="ja" style={{ fontSize: '1.2em' }}>
                  {c.kana}
                </span>{' '}
                ({c.romaji})
              </span>
            ))}
            .
          </p>
        )}

        {previous.length > 0 && <QuickCheck target={item} others={previous} />}
      </div>
    </article>
  );
}

/** A one-question recognition check among the characters seen so far. Not scored. */
function QuickCheck({ target, others }: { target: KanaItem; others: readonly KanaItem[] }) {
  const options = useMemo(() => {
    const pool = others.filter((o) => o.romaji !== target.romaji);
    return shuffle([target, ...shuffle(pool).slice(0, 3)]);
  }, [target, others]);
  const [picked, setPicked] = useState<string | null>(null);
  const correct = picked === target.id;
  return (
    <div className="quick-check sunk" role="group" aria-label="Quick check">
      <p>
        <strong>Quick check:</strong> which one is <span className="romaji">{target.romaji}</span>?
      </p>
      <div className="row">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`quick-option kana ${picked === o.id ? (o.id === target.id ? 'is-correct' : 'is-wrong') : ''}`}
            lang="ja"
            disabled={correct}
            onClick={() => {
              audioService.play(o.id === target.id ? 'correct' : 'incorrect');
              setPicked(o.id);
            }}
            aria-label={o.kana}
          >
            {o.kana}
          </button>
        ))}
      </div>
      <p className="small" aria-live="polite">
        {picked === null ? '' : correct ? 'Correct!' : `That one is ${getItem(picked)?.romaji}. Try again.`}
      </p>
    </div>
  );
}

/** Vocabulary / reading card. */
export function WordCard({ item }: { item: WordItem }) {
  useAutoPronounce(item.speech ?? item.kana);
  const { knowledge, assist } = useReading();
  const shown = wordSurface(item, knowledge);
  const usesKanji = shown !== item.kana && /[\u4e00-\u9fff]/.test(shown);
  return (
    <article className="teach-card word" aria-label={`${item.romaji}: ${item.meaning}`}>
      <div className="teach-visual">
        <motion.div className="teach-square word-square" variants={characterReveal} initial="initial" animate="animate" key={item.id}>
          <span className="kana word-hero" lang="ja">
            {usesKanji ? <Jp text={`${shown}|${item.kana}`} furigana={assist.furigana === 'none' ? 'none' : 'all'} spaced={false} /> : shown}
          </span>
        </motion.div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <SpeakButton text={item.speech ?? item.kana} />
        </div>
      </div>
      <div className="teach-body">
        <div className="teach-reading">
          <span className="teach-romaji">{item.romaji}</span>
        </div>
        <p className="teach-meaning">{item.meaning}</p>
        {item.note && <p className="notice info small">{item.note}</p>}
        {item.written && shown !== item.written && (
          <p className="small text-soft">
            Usually written <span className="kana" lang="ja" style={{ fontSize: '1.25em' }}>{item.written}</span>
            {/[\u30a0-\u30ff]/.test(item.written) ? ' in katakana — you will learn to read it in the Katakana track.' : ' with kanji.'}
          </p>
        )}
        <CharacterBreakdown text={shown === item.written && !usesKanji ? shown : item.kana} />
        {item.example && (
          <div className="word-example sunk">
            <JpSentence text={item.example.ja} en={item.example.en} romaji={assist.romaji} translation={assist.translation === 'after' ? 'tap' : assist.translation} furigana={assist.furigana} knownKanji={knowledge.kanji} spaced={assist.spaced} />
            <SpeakButton text={jpReading(item.example.ja)} size="sm" label="Play the example sentence" />
          </div>
        )}
      </div>
    </article>
  );
}

/** A kanji introduction: stroke player, meaning, readings, parts, memory aid, words and sentences. */
export function KanjiCard({ item }: { item: KanjiItem }) {
  useAutoPronounce(item.speech ?? item.kana);
  const { knowledge, assist } = useReading();
  const parts = getKanjiComponents(item.kana);
  const [focus, setFocus] = useState<string | null>(null);
  const highlight = useMemo(() => {
    if (!focus) return undefined;
    const strokes = parts.filter((p) => p.element === focus).flatMap((p) => p.strokes);
    return strokes.length > 0 ? new Set(strokes) : undefined;
  }, [focus, parts]);
  const words = item.wordIds.map((id) => getItem(id)).filter((w): w is WordItem => w?.kind === 'word');
  const lookalikes = (item.lookalikes ?? []).map((ch) => ({ ch, known: getKanjiByChar(ch) }));

  return (
    <article className="teach-card kanji-card" aria-labelledby={`teach-${item.id}`}>
      <div className="teach-visual">
        <motion.div className="teach-square kanji-square" variants={characterReveal} initial="initial" animate="animate" key={item.id}>
          <StrokePlayer character={item.kana} size={240} highlight={highlight} />
        </motion.div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <SpeakButton text={item.speech ?? item.kana} label={`Play ${item.speech ?? item.kana}`} />
          <Link className="btn btn-ghost btn-sm" to={`/writing/${encodeURIComponent(item.kana)}`} target="_blank" rel="noreferrer">
            <Icon name="brush" size={16} /> Practise writing
          </Link>
        </div>
      </div>

      <div className="teach-body">
        <div className="kanji-head">
          <span className="kanji-glyph" lang="ja" id={`teach-${item.id}`}>
            {item.kana}
          </span>
          <div className="stack" style={{ gap: 2 }}>
            <span className="teach-meaning">{item.meaning}</span>
            <span className="small text-soft">{item.strokeCount} strokes</span>
          </div>
        </div>

        <dl className="kanji-readings">
          {item.kunyomi.length > 0 && (
            <div>
              <dt>
                Kun’yomi <span className="small text-faint">native Japanese reading</span>
              </dt>
              <dd>
                {item.kunyomi.map((r) => (
                  <span key={r.kana + (r.okurigana ?? '')} className="reading-chip" lang="ja">
                    {r.kana}
                    {r.okurigana && <span className="okurigana">{r.okurigana}</span>}
                    <span className="romaji small">{kanaToRomaji(r.kana + (r.okurigana ?? ''))}</span>
                  </span>
                ))}
              </dd>
            </div>
          )}
          {item.onyomi.length > 0 && (
            <div>
              <dt>
                On’yomi <span className="small text-faint">from Chinese, used in compounds</span>
              </dt>
              <dd>
                {item.onyomi.map((r) => (
                  <span key={r.kana} className="reading-chip on" lang="ja">
                    {r.kana}
                    <span className="romaji small">{kanaToRomaji(r.kana)}</span>
                  </span>
                ))}
              </dd>
            </div>
          )}
        </dl>
        {item.readingNote && <p className="notice info small">{item.readingNote}</p>}

        <div className="stack" style={{ gap: 'var(--s-2)' }}>
          <strong>Parts</strong>
          <ul className="kanji-parts">
            {item.components.map((c) => {
              const hasStrokes = parts.some((p) => p.element === c.element) && parts.length > 1;
              return (
                <li key={c.element + c.meaning}>
                  {hasStrokes ? (
                    <button type="button" className={`part-chip ${focus === c.element ? 'is-on' : ''}`} aria-pressed={focus === c.element} onClick={() => setFocus((f) => (f === c.element ? null : c.element))}>
                      <span lang="ja">{c.element}</span>
                    </button>
                  ) : (
                    <span className="part-chip static" lang="ja">{c.element}</span>
                  )}
                  <span className="small text-soft">{c.meaning}</span>
                </li>
              );
            })}
          </ul>
          {parts.length > 1 && <p className="small text-faint">Tap a part to highlight its strokes.</p>}
        </div>

        {item.origin && (
          <div className="origin-note">
            <strong>Origin</strong> <span className="chip">{ORIGIN_LABEL[item.origin.type]}</span>
            <p className="small">{item.origin.note}</p>
          </div>
        )}
        <div className="mnemonic">
          <span className="mnemonic-emoji" aria-hidden="true">
            <Icon name="bulb" size={22} />
          </span>
          <div className="stack" style={{ gap: 4 }}>
            <strong>Memory aid</strong>
            <p>{item.mnemonic}</p>
            <p className="small text-faint">An invented story to help you remember{item.origin ? ' — not the real history above' : ', not real etymology'}.</p>
          </div>
        </div>

        {words.length > 0 && (
          <div className="stack" style={{ gap: 'var(--s-2)' }}>
            <strong>Words with {item.kana}</strong>
            <ul className="kanji-words">
              {words.map((w) => (
                <li key={w.id}>
                  <Jp text={`${w.written}|${w.kana}`} furigana="all" spaced={false} className="kanji-word" />
                  <span className="small">
                    <span className="romaji">{w.romaji}</span> <span className="text-soft">{w.meaning}</span>
                  </span>
                  <SpeakButton text={w.speech ?? w.kana} size="sm" label={`Play ${w.romaji}`} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="stack" style={{ gap: 'var(--s-2)' }}>
          <strong>In sentences</strong>
          {item.examples.map((ex) => (
            <div key={ex.ja} className="word-example sunk">
              <JpSentence text={ex.ja} en={ex.en} romaji={assist.romaji} translation={assist.translation === 'after' ? 'tap' : assist.translation} furigana={assist.furigana === 'none' ? 'unknown' : assist.furigana} knownKanji={knowledge.kanji} spaced={assist.spaced} />
            </div>
          ))}
        </div>

        {lookalikes.length > 0 && (
          <p className="small text-soft">
            Looks like:{' '}
            {lookalikes.map(({ ch, known }, i) => (
              <span key={ch}>
                {i > 0 && ', '}
                <span className="kana" lang="ja" style={{ fontSize: '1.3em' }}>{ch}</span>
                {known ? ` (${known.meaning})` : ''}
              </span>
            ))}
          </p>
        )}
      </div>
    </article>
  );
}

const ORIGIN_LABEL: Record<NonNullable<KanjiItem['origin']>['type'], string> = {
  pictograph: 'Picture',
  indicator: 'Sign',
  compound: 'Combined meaning',
  'phono-semantic': 'Meaning + sound',
};

/** Shows the characters that make up a word, so reading links back to the chart. */
function CharacterBreakdown({ text }: { text: string }) {
  const parts: { kana: string; romaji?: string }[] = [];
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const pair = chars[i]! + (chars[i + 1] ?? '');
    const yoon = /[ゃゅょャュョァィゥェォ]/.test(chars[i + 1] ?? '') ? getKanaRomaji(pair) : undefined;
    if (yoon) {
      parts.push({ kana: pair, romaji: yoon });
      i++;
      continue;
    }
    const ch = chars[i]!;
    if (/\s/.test(ch)) continue;
    parts.push({ kana: ch, ...(getKanaRomaji(ch) ? { romaji: getKanaRomaji(ch)! } : {}) });
  }
  return (
    <div className="breakdown" aria-label="Characters in this word">
      {parts.map((p, i) => (
        <span key={i} className="breakdown-cell">
          <span className="kana" lang="ja">
            {p.kana}
          </span>
          <span className="small text-soft">{p.romaji ?? (p.kana === 'っ' || p.kana === 'ッ' ? 'pause' : p.kana === 'ー' ? 'long' : '')}</span>
        </span>
      ))}
    </div>
  );
}

function getKanaRomaji(kana: string): string | undefined {
  const item = getKanaByChar(kana);
  if (!item) return undefined;
  if (item.id === 'hira-wo' || item.id === 'kata-wo') return 'o';
  return item.romaji;
}

export function RuleCard({ rule }: { rule: RuleSection }) {
  return (
    <article className="teach-card rule">
      <div className="teach-body" style={{ gridColumn: '1 / -1' }}>
        <h2 className="rule-heading">{rule.heading}</h2>
        <p className="rule-body">{rule.body}</p>
        <ExampleList examples={rule.examples} />
      </div>
    </article>
  );
}

/** Overview of all words in a rule lesson before its quiz. */
export function WordListCard({ items }: { items: readonly WordItem[] }) {
  return (
    <article className="teach-card rule">
      <div className="teach-body" style={{ gridColumn: '1 / -1' }}>
        <h2 className="rule-heading">Words to practise</h2>
        <p className="text-soft">Listen to each word. The quiz asks you to read them.</p>
        <ExampleList examples={items.map((w) => ({ kana: w.kana, romaji: w.romaji, meaning: w.meaning, ...(w.note ? { note: w.note } : {}) }))} />
      </div>
    </article>
  );
}

/** "Read these words": words that just became readable, kana first; tap to reveal reading and meaning. */
export function ReadWordsCard({ words }: { words: readonly WordItem[] }) {
  const speak = useSpeak();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string, text: string) => {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    void speak(text);
  };
  return (
    <article className="teach-card rule">
      <div className="teach-body" style={{ gridColumn: '1 / -1' }}>
        <h2 className="rule-heading">Now you can read these words</h2>
        <p className="text-soft">
          Say each word from the kana first. Then tap it to hear it and see the reading and meaning. ★ means you may already know it: English borrowed it from Japanese, or Japanese from English.
          Real signs write loanwords in katakana; it follows the same chart.
        </p>
        <ul className="read-words">
          {words.map((w) => (
            <li key={w.id}>
              <button type="button" className="read-word" aria-expanded={open.has(w.id)} onClick={() => toggle(w.id, w.speech ?? w.kana)}>
                <span className="kana read-word-kana" lang="ja">
                  {w.kana}
                </span>
                <span className="read-word-info">
                  {w.loanword && <span className="chip chip-kin" title="Loanword">★</span>}
                  {open.has(w.id) ? (
                    <>
                      <span className="romaji">{w.romaji}</span>
                      <span className="text-soft">{w.meaning}</span>
                    </>
                  ) : (
                    <span className="small text-faint">tap to check</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
