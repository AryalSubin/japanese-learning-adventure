import { useSettingsLoaded } from '../../hooks/useLiveData';
import { settingsRepository } from '../../database/repositories/gameRepository';
import { getActiveProfileId } from '../../database/init';
import { audioService } from '../../services/audioService';

/**
 * Sound on/off, always one tap away in the top bar. It mutes everything
 * (effects, music and pronunciation), the same as "Mute everything" in
 * Settings. Muting folds the sound waves away and draws a slash; unmuting
 * ripples the waves back out and plays a soft tap.
 */
export function SoundToggle() {
  const settings = useSettingsLoaded();
  if (!settings) return null;
  const muted = settings.masterMute;
  const toggle = () => {
    const next = !muted;
    void settingsRepository.update(getActiveProfileId(), { masterMute: next });
    if (!next) {
      audioService.configure({ masterMute: false, sfxVolume: settings.sfxVolume, musicVolume: settings.musicVolume, musicEnabled: settings.musicEnabled });
      audioService.unlock();
      audioService.play('tap');
    }
  };
  return (
    <button
      type="button"
      className={`icon-btn sound-toggle ${muted ? 'is-muted' : ''}`}
      aria-pressed={!muted}
      aria-label={muted ? 'Sound is off. Turn sound on' : 'Sound is on. Turn sound off'}
      title={muted ? 'Sound off' : 'Sound on'}
      onClick={toggle}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="st-body" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        <path className="st-wave st-wave-1" d="M15.5 9a4 4 0 0 1 0 6" />
        <path className="st-wave st-wave-2" d="M18 6.5a7.5 7.5 0 0 1 0 11" />
        <path className="st-slash" d="M15 9.5l5 5M20 9.5l-5 5" pathLength="1" />
      </svg>
    </button>
  );
}
