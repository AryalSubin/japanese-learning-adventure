export type RomajiMode = 'auto' | 'always' | 'hint' | 'never';
export type AnimationLevel = 'full' | 'reduced' | 'minimal';
export type MusicMood = 'auto' | 'peaceful' | 'lofi' | 'energetic' | 'exploration';

export interface Settings {
  romajiMode: RomajiMode;
  /** Speak each new character / question prompt automatically. */
  autoPronounce: boolean;
  /** Speech rate passed to SpeechSynthesis (0.5..1.2). */
  speechRate: number;
  /** Preferred voice URI; null picks the best available ja-JP voice. */
  voiceURI: string | null;
  masterMute: boolean;
  musicEnabled: boolean;
  musicMood: MusicMood;
  /** 0..1 */
  musicVolume: number;
  /** 0..1 */
  sfxVolume: number;
  animationLevel: AnimationLevel;
  /** Optional daily goal in correct answers + writing sessions. 0 disables it. */
  dailyGoal: number;
}

export const DEFAULT_SETTINGS: Settings = {
  romajiMode: 'auto',
  autoPronounce: true,
  speechRate: 0.85,
  voiceURI: null,
  masterMute: false,
  musicEnabled: false,
  musicMood: 'auto',
  musicVolume: 0.35,
  sfxVolume: 0.6,
  animationLevel: 'full',
  dailyGoal: 0,
};
