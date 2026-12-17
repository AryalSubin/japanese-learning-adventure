import { useMemo, useState } from 'react';
import type { LearningItem } from '../../types/curriculum';
import { shuffle } from '../../utils/random';
import { audioService } from '../../services/audioService';
import { useSpeak } from '../../hooks/useSpeech';

/**
 * Recognition exercise: match each character to its romaji. Unscored practice
 * between the teaching steps and the lesson quiz.
 */
export function MatchPairs({ items, onDone }: { items: readonly LearningItem[]; onDone: () => void }) {
  const left = useMemo(() => shuffle([...items]), [items]);
  const right = useMemo(() => shuffle([...items]), [items]);
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string | null>(null);
  const speak = useSpeak();
  const allDone = matched.size === items.length;
  // Kanji match to their meaning; kana and words to their reading.
  const answerOf = (item: LearningItem) => (item.kind === 'kanji' ? item.meaning.split(';')[0]! : item.romaji);
  const kanjiMode = items.some((i) => i.kind === 'kanji');

  const pickRomaji = (id: string) => {
    if (!selected || matched.has(id)) return;
    if (id === selected) {
      audioService.play('correct');
      const item = items.find((i) => i.id === id);
      if (item) void speak(item.speech ?? item.kana);
      setMatched(new Set([...matched, id]));
      setSelected(null);
    } else {
      audioService.play('incorrect');
      setWrong(id);
      setTimeout(() => setWrong(null), 500);
    }
  };

  return (
    <section className="match card" aria-labelledby="match-h">
      <h2 id="match-h">Match the pairs</h2>
      <p className="text-soft">Tap a character, then the {kanjiMode ? 'meaning' : 'romaji'} that goes with it.</p>
      <div className="match-grid">
        <div className="match-col" role="group" aria-label="Characters">
          {left.map((item) => (
            <button
              key={item.id}
              type="button"
              lang="ja"
              className={`match-tile kana ${selected === item.id ? 'is-selected' : ''} ${matched.has(item.id) ? 'is-matched' : ''}`}
              disabled={matched.has(item.id)}
              aria-pressed={selected === item.id}
              onClick={() => {
                audioService.play('tap');
                setSelected(item.id);
              }}
            >
              {item.kana}
            </button>
          ))}
        </div>
        <div className="match-col" role="group" aria-label={kanjiMode ? 'Meanings' : 'Romaji'}>
          {right.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`match-tile ${kanjiMode ? '' : 'romaji'} ${matched.has(item.id) ? 'is-matched' : ''} ${wrong === item.id ? 'is-wrong' : ''}`}
              disabled={matched.has(item.id) || !selected}
              onClick={() => pickRomaji(item.id)}
            >
              {answerOf(item)}
            </button>
          ))}
        </div>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <span className="small text-soft" aria-live="polite">
          {matched.size}/{items.length} matched
        </span>
        <button type="button" className={`btn ${allDone ? 'btn-primary' : 'btn-ghost'}`} onClick={onDone}>
          {allDone ? 'Start the quiz' : 'Skip to the quiz'}
        </button>
      </div>
    </section>
  );
}
