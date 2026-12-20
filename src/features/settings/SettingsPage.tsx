import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router';
import { featureActions } from '../../hooks/useFeatures';
import { useSettingsLoaded } from '../../hooks/useLiveData';
import { useSpeechStatus, useSpeak } from '../../hooks/useSpeech';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { promptInstall, useInstallState } from '../../services/installService';
import { useUiStore } from '../../stores/uiStore';
import { settingsRepository } from '../../database/repositories/gameRepository';
import { getActiveProfileId, requestPersistentStorage } from '../../database/init';
import { speechService } from '../../services/speechService';
import { audioService } from '../../services/audioService';
import {
  BACKUP_FILENAME,
  deleteInternalBackup,
  downloadText,
  exportBackupJson,
  importBackup,
  listInternalBackups,
  parseBackup,
  resetProgress,
  restoreInternalBackup,
} from '../../services/backupService';
import type { BackupFile } from '../../database/backup/validation';
import type { Settings } from '../../types/settings';
import { Dialog } from '../../components/shared/Dialog';
import { Icon } from '../../components/shared/Icon';
import { Loading, PageHeader } from '../../components/shared/Bits';
import './settings.css';

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const id = `set-${title.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section className="settings-section" aria-labelledby={id}>
      <div className="settings-section-head">
        <h2 id={id}>{title}</h2>
        {description && <p className="small text-soft">{description}</p>}
      </div>
      <div className="settings-section-body">{children}</div>
    </section>
  );
}

function Switch({ label, hint, checked, disabled, onChange }: { label: string; hint?: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="setting-row" style={disabled ? { opacity: 0.55 } : undefined}>
      <label className="switch">
        <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className="track" />
        <span className="stack" style={{ gap: 0 }}>
          <span className="field-label">{label}</span>
          {hint && <span className="field-hint">{hint}</span>}
        </span>
      </label>
    </div>
  );
}

function Segmented<T extends string>({ label, hint, value, options, onChange }: { label: string; hint?: string; value: T; options: readonly [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="setting-row field" role="group" aria-label={label}>
      <span className="field-label">{label}</span>
      <div className="segmented">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

function Slider({ label, value, min, max, step, format, onChange, disabled }: { label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void; disabled?: boolean }) {
  const id = `slider-${label.replace(/\W+/g, '-')}`;
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  return (
    <div className="setting-row field">
      <label className="field-label" htmlFor={id}>
        {label} <span className="text-soft" style={{ fontWeight: 400 }}>{format(local)}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={local}
        disabled={disabled}
        onChange={(e) => setLocal(Number(e.target.value))}
        onPointerUp={() => onChange(local)}
        onKeyUp={() => onChange(local)}
        onBlur={() => local !== value && onChange(local)}
      />
    </div>
  );
}

const SPEECH_MESSAGES = {
  ready: 'A Japanese voice is available on this device.',
  loading: 'Looking for voices…',
  'no-japanese-voice':
    'No Japanese voice was found. Speech will use your browser’s default voice, which may mispronounce Japanese. Install a Japanese voice in your operating system’s language or speech settings, then reload this page.',
  unsupported: 'This browser does not support speech synthesis. Everything else works; pronunciation buttons will be silent.',
} as const;

export default function SettingsPage() {
  const settings = useSettingsLoaded();
  const speechStatus = useSpeechStatus();
  const speak = useSpeak();
  const toast = useUiStore((s) => s.toast);
  const navigate = useNavigate();
  const update = (patch: Partial<Settings>) => void settingsRepository.update(getActiveProfileId(), patch);

  if (!settings) return <Loading />;
  const voices = speechStatus === 'loading' || speechStatus === 'unsupported' ? [] : speechService.voiceOptions();

  return (
    <div className="page settings-page">
      <PageHeader title="Settings" ja="せってい">
        Changes save automatically on this device.
      </PageHeader>

      <Section title="Learning">
        <Segmented
          label="Romaji help"
          value={settings.romajiMode}
          options={[
            ['auto', 'Fade as I improve'],
            ['always', 'Always show'],
            ['hint', 'Tap to reveal'],
            ['never', 'Hide'],
          ]}
          hint="Romaji (letters) helps at first. Reading without it builds real fluency. With “fade”, hints become optional as your accuracy grows. You can always tap to see them."
          onChange={(romajiMode) => update({ romajiMode })}
        />
        <Switch
          label="Pronounce automatically"
          hint="Speak each new character and answer aloud."
          checked={settings.autoPronounce}
          onChange={(autoPronounce) => update({ autoPronounce })}
        />
      </Section>

      <Section title="Sections" description="New learners start with Home and Lessons; Practice, Read and the rest open as lessons are finished.">
        <Switch
          label="Show every section now"
          hint="For learners who already know some Japanese. Lessons still open in order."
          checked={settings.showAllFeatures}
          onChange={(on) => void featureActions.setShowAll(on)}
        />
        <div className="setting-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              void featureActions.replayOnboarding();
              navigate('/');
            }}
          >
            Show the welcome guide again
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => window.dispatchEvent(new Event('keyboard:help'))}>
            Keyboard shortcuts
          </button>
        </div>
      </Section>

      <Section title="Reading help" description="How Japanese text is shown in conversations, grammar and exercises. “Match my level” fades help as you improve; you can override each one.">
        <Segmented
          label="Romaji"
          value={settings.readingRomaji}
          options={[
            ['auto', 'Match my level'],
            ['on', 'Show'],
            ['off', 'Hide'],
          ]}
          onChange={(readingRomaji) => update({ readingRomaji })}
        />
        <Segmented
          label="Furigana (readings over kanji)"
          value={settings.readingFurigana}
          options={[
            ['auto', 'Match my level'],
            ['on', 'Show'],
            ['off', 'Hide'],
          ]}
          onChange={(readingFurigana) => update({ readingFurigana })}
        />
        <Segmented
          label="English translations"
          value={settings.readingTranslation}
          options={[
            ['auto', 'Match my level'],
            ['on', 'Show'],
            ['off', 'After I answer'],
          ]}
          onChange={(readingTranslation) => update({ readingTranslation })}
        />
        <Switch label="Word meanings under lines" checked={settings.readingVocab} onChange={(readingVocab) => update({ readingVocab })} />
        <Switch label="Grammar hints" checked={settings.readingGrammar} onChange={(readingGrammar) => update({ readingGrammar })} />
        <Switch label="Character and culture notes" checked={settings.readingNotes} onChange={(readingNotes) => update({ readingNotes })} />
        <Switch
          label="Hard Mode"
          hint="Japanese only: no furigana, romaji, translations or hints until you have answered. Everything is revealed afterwards."
          checked={settings.hardMode}
          onChange={(hardMode) => update({ hardMode })}
        />
      </Section>

      <Section title="Daily session">
        <Segmented
          label="Session length"
          value={String(settings.dailyMinutes) as '10' | '15' | '20'}
          options={[
            ['10', '10 minutes'],
            ['15', '15 minutes'],
            ['20', '20 minutes'],
          ]}
          onChange={(v) => update({ dailyMinutes: Number(v) })}
        />
      </Section>

      <Section title="Study pet" description="Pets are company, never a requirement: every lesson works the same with them turned off.">
        <Switch label="Show my pet" checked={settings.petEnabled} onChange={(petEnabled) => update({ petEnabled })} />
        <Switch
          label="Pet joins quizzes and exercises"
          hint="A small corner companion that reacts to your answers. You can also hide it for one session from the corner."
          checked={settings.petInExercises}
          disabled={!settings.petEnabled}
          onChange={(petInExercises) => update({ petInExercises })}
        />
        <Switch label="Compact pet" hint="A smaller pet that takes less space." checked={settings.petCompact} disabled={!settings.petEnabled} onChange={(petCompact) => update({ petCompact })} />
        <Switch label="Pet on every screen" hint="A small pet follows you around the app." checked={settings.petBuddy} disabled={!settings.petEnabled} onChange={(petBuddy) => update({ petBuddy })} />
        <Switch label="Pet tells jokes" hint="Now and then, in Japanese with English underneath. Tap your pet for one any time." checked={settings.petJokes} disabled={!settings.petEnabled || !settings.petBuddy} onChange={(petJokes) => update({ petJokes })} />
      </Section>

      <Section title="Pronunciation voice" description="Speech uses the voices installed on your device and works offline when the voice is local.">
        <p className={`notice ${speechStatus === 'ready' ? 'info' : speechStatus === 'loading' ? 'info' : ''}`}>{SPEECH_MESSAGES[speechStatus]}</p>
        {voices.length > 0 && (
          <div className="setting-row field">
            <label className="field-label" htmlFor="voice-select">
              Voice
            </label>
            <select id="voice-select" className="select" value={settings.voiceURI ?? ''} onChange={(e) => update({ voiceURI: e.target.value || null })}>
              <option value="">Automatic (best Japanese voice)</option>
              {voices.map((v) => (
                <option key={v.uri} value={v.uri}>
                  {v.name} ({v.lang}
                  {v.local ? '' : ', online'})
                </option>
              ))}
            </select>
          </div>
        )}
        <Slider label="Speaking speed" value={settings.speechRate} min={0.5} max={1.2} step={0.05} format={(v) => `${v.toFixed(2)}×`} onChange={(speechRate) => update({ speechRate })} />
        <div>
          <button type="button" className="btn btn-secondary" disabled={speechStatus === 'unsupported'} onClick={() => void speak('あいうえお。こんにちは。')}>
            <Icon name="speaker" size={18} /> Test: あいうえお
          </button>
        </div>
      </Section>

      <Section title="Sound & music" description="Nothing plays until you first tap or click in the app. The music is composed live in your browser.">
        <Switch label="Mute everything" checked={settings.masterMute} onChange={(masterMute) => update({ masterMute })} />
        <Slider label="Sound effects" value={settings.sfxVolume} min={0} max={1} step={0.05} disabled={settings.masterMute} format={(v) => `${Math.round(v * 100)}%`} onChange={(sfxVolume) => update({ sfxVolume })} />
        <div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={settings.masterMute}
            onClick={() => {
              audioService.unlock();
              audioService.play('correct');
            }}
          >
            Play a test sound
          </button>
        </div>
        <Switch label="Background music" hint="Gentle original music on pentatonic scales." checked={settings.musicEnabled} onChange={(musicEnabled) => update({ musicEnabled })} />
        <Segmented
          label="Music style"
          value={settings.musicMood}
          options={[
            ['auto', 'Match the page'],
            ['peaceful', 'Peaceful'],
            ['lofi', 'Lo-fi'],
            ['exploration', 'Exploration'],
            ['energetic', 'Energetic'],
          ]}
          onChange={(musicMood) => update({ musicMood })}
        />
        <Slider label="Music volume" value={settings.musicVolume} min={0} max={1} step={0.05} disabled={!settings.musicEnabled || settings.masterMute} format={(v) => `${Math.round(v * 100)}%`} onChange={(musicVolume) => update({ musicVolume })} />
      </Section>

      <Section title="Motion">
        <Segmented
          label="Animations"
          value={settings.animationLevel}
          options={[
            ['full', 'Full'],
            ['reduced', 'Reduced'],
            ['minimal', 'Minimal'],
          ]}
          hint="If your device is set to reduce motion, large movement is always turned off."
          onChange={(animationLevel) => update({ animationLevel })}
        />
      </Section>

      <DataSection onToast={toast} />
      <InstallSection />
      <StorageSection />

      <Section title="About">
        <p className="small text-soft">
          Japanese Learning Adventure, version {__APP_VERSION__}. Runs entirely in your browser: no account, no server, no tracking. Stroke order data from KanjiVG (CC BY-SA 3.0). Conversations, characters and pets are original to this app.
        </p>
      </Section>
    </div>
  );
}

type Pending = { kind: 'import'; backup: BackupFile; counts: Record<string, number>; fileName: string } | { kind: 'reset' } | { kind: 'restore'; id: number; label: string };

function DataSection({ onToast }: { onToast: (m: string, o?: { tone?: 'default' | 'error' }) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const backups = useLiveQuery(() => listInternalBackups(), []);

  const exportAction = useAsyncAction(async () => {
    downloadText(await exportBackupJson(), BACKUP_FILENAME);
    onToast(`Saved ${BACKUP_FILENAME} to your downloads.`);
  });

  const readFile = async (file: File) => {
    setErrors([]);
    if (file.size > 20 * 1024 * 1024) {
      setErrors(['This file is too large to be a backup from this app.']);
      return;
    }
    const result = parseBackup(await file.text());
    if (!result.ok) setErrors(result.errors);
    else setPending({ kind: 'import', backup: result.backup, counts: result.counts, fileName: file.name });
  };

  const confirmAction = useAsyncAction(async () => {
    if (!pending) return;
    if (pending.kind === 'import') {
      await importBackup(pending.backup);
      onToast('Backup imported. Your previous data was saved as a recovery point first.');
    } else if (pending.kind === 'reset') {
      await resetProgress();
      onToast('Progress reset. A recovery point with your old progress was saved first.');
    } else {
      await restoreInternalBackup(pending.id);
      onToast('Recovery point restored.');
    }
    setPending(null);
  });

  const del = useAsyncAction(async (id: number) => {
    await deleteInternalBackup(id);
  });

  const exported = pending?.kind === 'import' ? new Date(pending.backup.exportedAt) : null;

  return (
    <Section title="Your data" description="Progress is stored only in this browser on this device. Export a backup regularly; clearing browser data or uninstalling the browser deletes progress.">
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={() => void exportAction.run()} disabled={exportAction.pending}>
          <Icon name="download" size={18} /> Export backup
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
          <Icon name="upload" size={18} /> Import backup…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void readFile(file);
          }}
        />
      </div>
      {errors.length > 0 && (
        <div className="notice error" role="alert">
          <div className="stack" style={{ gap: 4 }}>
            <strong>This file can't be imported. Nothing was changed.</strong>
            <ul className="small" style={{ margin: 0, paddingLeft: '1.2em' }}>
              {errors.slice(0, 6).map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="setting-row">
        <h3 className="settings-sub">Recovery points</h3>
        <p className="small text-soft">Saved automatically before every import, reset or restore. The 10 most recent are kept.</p>
        {!backups ? null : backups.length === 0 ? (
          <p className="small text-faint">None yet.</p>
        ) : (
          <ul className="backup-list">
            {backups.map((b) => {
              const label = `${new Date(b.createdAt).toLocaleString()} · ${b.reason === 'before-import' ? 'before import' : b.reason === 'before-reset' ? 'before reset' : 'before restore'}`;
              return (
                <li key={b.id}>
                  <span className="stack" style={{ gap: 0 }}>
                    <span>{label}</span>
                    <span className="small text-faint">{(b.sizeBytes / 1024).toFixed(1)} KB</span>
                  </span>
                  <span className="row" style={{ marginLeft: 'auto' }}>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPending({ kind: 'restore', id: b.id!, label })}>
                      Restore
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" aria-label={`Delete recovery point from ${label}`} disabled={del.pending} onClick={() => void del.run(b.id!)}>
                      Delete
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="setting-row danger-zone">
        <h3 className="settings-sub">Start over</h3>
        <p className="small text-soft">Erase all lessons, progress, coins and items on this device. A recovery point is saved first.</p>
        <div>
          <button type="button" className="btn btn-danger" onClick={() => setPending({ kind: 'reset' })}>
            Reset progress…
          </button>
        </div>
      </div>

      <Dialog
        open={Boolean(pending)}
        dismissible={!confirmAction.pending}
        title={pending?.kind === 'import' ? 'Replace your progress with this backup?' : pending?.kind === 'reset' ? 'Reset all progress?' : 'Restore this recovery point?'}
        onClose={() => setPending(null)}
        actions={
          <>
            <button type="button" className="btn btn-ghost" data-autofocus onClick={() => setPending(null)} disabled={confirmAction.pending}>
              Cancel
            </button>
            <button type="button" className={`btn ${pending?.kind === 'reset' ? 'btn-danger' : 'btn-primary'}`} onClick={() => void confirmAction.run()} disabled={confirmAction.pending}>
              {confirmAction.pending ? 'Working…' : pending?.kind === 'import' ? 'Replace my progress' : pending?.kind === 'reset' ? 'Reset progress' : 'Restore'}
            </button>
          </>
        }
      >
        {pending?.kind === 'import' && (
          <div className="stack">
            <p>
              <strong>{pending.fileName}</strong>
              {exported && !Number.isNaN(exported.getTime()) ? `, exported ${exported.toLocaleString()}` : ''}.
            </p>
            <p className="small text-soft">
              It contains {pending.counts.lessonProgress ?? 0} lesson records, {pending.counts.characterProgress ?? 0} character records and {pending.counts.achievements ?? 0} achievements.
            </p>
            <p>Importing replaces everything currently on this device. Your current data is saved as a recovery point first, so you can undo this.</p>
          </div>
        )}
        {pending?.kind === 'reset' && <p>All learning progress, coins, companions and items will be erased. Your settings are reset too. A recovery point is saved first, so you can undo this.</p>}
        {pending?.kind === 'restore' && <p>Your progress will be replaced with the recovery point from {pending.label}. Your current progress is saved as a new recovery point first.</p>}
      </Dialog>
    </Section>
  );
}

function InstallSection() {
  const install = useInstallState();
  const toast = useUiStore((s) => s.toast);
  return (
    <Section title="Install the app" description="An installed app opens from your home screen or desktop, works offline, and its data is less likely to be cleared by the browser.">
      {install.kind === 'installed' && <p className="small">You're using the installed app.</p>}
      {install.kind === 'prompt' && (
        <div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={async () => {
              const outcome = await promptInstall();
              if (outcome === 'accepted') toast('Installing Kana Quest. Open it from your home screen or app list.');
            }}
          >
            Install Kana Quest
          </button>
        </div>
      )}
      {install.kind === 'ios' && (
        <>
          <p className="small">
            {install.safari ? 'In Safari, tap ' : "Open this browser's "}
            <strong>Share</strong>
            {install.safari ? ', then ' : ' menu, then choose '}
            <strong>Add to Home Screen</strong>.
          </p>
          <p className="small text-soft">
            On iPhone and iPad the home screen app keeps its own progress, separate from the browser. To carry progress over, export a backup above and import it in the app.
          </p>
        </>
      )}
      {install.kind === 'unavailable' && (
        <p className="small text-soft">
          This browser isn't offering to install right now. Chrome and Edge (desktop and Android) and Safari on iPhone and iPad can install it. If it's already installed, open it from your apps instead.
        </p>
      )}
    </Section>
  );
}

function StorageSection() {
  const [info, setInfo] = useState<{ usage?: number; quota?: number; persisted: boolean | null } | null>(null);
  const toast = useUiStore((s) => s.toast);
  const load = async () => {
    const estimate = navigator.storage?.estimate ? await navigator.storage.estimate().catch(() => undefined) : undefined;
    const persisted = navigator.storage?.persisted ? await navigator.storage.persisted().catch(() => null) : null;
    setInfo({ ...(estimate?.usage !== undefined ? { usage: estimate.usage } : {}), ...(estimate?.quota !== undefined ? { quota: estimate.quota } : {}), persisted });
  };
  useEffect(() => {
    void load();
  }, []);
  const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`;
  return (
    <Section title="Storage" description="Browsers may clear website data when space runs low unless storage is marked as persistent.">
      {info ? (
        <>
          <p className="small">
            {info.usage !== undefined ? `Using ${mb(info.usage)}` : 'Usage unknown'}
            {info.quota ? ` of ${mb(info.quota)} available to this app.` : '.'}
          </p>
          <p className="small">
            Persistent storage:{' '}
            <strong>{info.persisted === null ? 'not supported by this browser' : info.persisted ? 'on: the browser will not clear this data automatically' : 'off'}</strong>
          </p>
          {info.persisted === false && (
            <div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={async () => {
                  const status = await requestPersistentStorage();
                  toast(status === 'persisted' ? 'Storage is now persistent.' : 'The browser declined for now. It often allows this after you install the app or use it regularly.');
                  void load();
                }}
              >
                Ask the browser to keep my data
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="small text-soft">Checking storage…</p>
      )}
    </Section>
  );
}
