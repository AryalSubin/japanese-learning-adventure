import type { Settings } from '../../types/settings';
import type { Assistance } from '../../services/stageService';
import { settingsRepository } from '../../database/repositories/gameRepository';
import { getActiveProfileId } from '../../database/init';
import { useSettings } from '../../hooks/useLiveData';

const update = (patch: Partial<Settings>) => void settingsRepository.update(getActiveProfileId(), patch);

interface Toggle {
  key: string;
  label: string;
  ja: string;
  on: boolean;
  set: (on: boolean) => void;
}

/**
 * Independent display switches for reading. Each choice is saved; romaji,
 * furigana and English start from the learner's stage ("auto") until changed.
 */
export function ReadingToolbar({ assist }: { assist: Assistance }) {
  const s = useSettings();
  const hard = s.hardMode;
  const toggles: Toggle[] = [
    { key: 'romaji', label: 'Romaji', ja: 'ローマじ', on: assist.romaji !== 'hide', set: (on) => update({ readingRomaji: on ? 'on' : 'off' }) },
    { key: 'furigana', label: 'Furigana', ja: 'ふりがな', on: assist.furigana !== 'none', set: (on) => update({ readingFurigana: on ? 'on' : 'off' }) },
    { key: 'english', label: 'English', ja: 'えいご', on: assist.translation !== 'after', set: (on) => update({ readingTranslation: on ? 'on' : 'off' }) },
    { key: 'vocab', label: 'Word meanings', ja: 'ことば', on: s.readingVocab, set: (on) => update({ readingVocab: on }) },
    { key: 'grammar', label: 'Grammar hints', ja: 'ぶんぽう', on: s.readingGrammar, set: (on) => update({ readingGrammar: on }) },
    { key: 'notes', label: 'Character notes', ja: 'メモ', on: s.readingNotes, set: (on) => update({ readingNotes: on }) },
  ];
  const custom = s.readingRomaji !== 'auto' || s.readingFurigana !== 'auto' || s.readingTranslation !== 'auto';
  return (
    <div className="reading-toolbar" role="group" aria-label="Reading display">
      <div className="reading-toggles">
        {toggles.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`reading-toggle ${t.on && !hard ? 'is-on' : ''}`}
            aria-pressed={t.on && !hard}
            disabled={hard}
            onClick={() => t.set(!t.on)}
          >
            <span className="reading-toggle-dot" aria-hidden="true">
              {t.on && !hard ? '✓' : ''}
            </span>
            {t.label}
          </button>
        ))}
      </div>
      <div className="reading-toolbar-end">
        {custom && !hard && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => update({ readingRomaji: 'auto', readingFurigana: 'auto', readingTranslation: 'auto' })}>
            Match my level
          </button>
        )}
        <button type="button" className={`reading-toggle is-hard ${hard ? 'is-on' : ''}`} aria-pressed={hard} onClick={() => update({ hardMode: !hard })}>
          <span className="reading-toggle-dot" aria-hidden="true">
            {hard ? '✓' : ''}
          </span>
          Hard Mode
        </button>
      </div>
      {hard && <p className="small text-soft reading-hard-note">Hard Mode: Japanese only. Furigana, romaji, translations and hints appear after you answer the questions.</p>}
    </div>
  );
}
