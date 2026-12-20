export type RomajiMode = 'auto' | 'always' | 'hint' | 'never';
export type AnimationLevel = 'full' | 'reduced' | 'minimal';
export type MusicMood = 'auto' | 'peaceful' | 'lofi' | 'energetic' | 'exploration';
/** 'auto' follows the learner's stage; 'on'/'off' force it. */
export type AssistMode = 'auto' | 'on' | 'off';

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
  /** Reading & conversation display. Each toggle is independent and remembered. */
  readingRomaji: AssistMode;
  readingFurigana: AssistMode;
  readingTranslation: AssistMode;
  readingVocab: boolean;
  readingGrammar: boolean;
  readingNotes: boolean;
  /** Japanese only: no romaji, furigana, translations or hints before answering. */
  hardMode: boolean;
  /** Learning pet. Learning never depends on it. */
  petEnabled: boolean;
  petInExercises: boolean;
  petCompact: boolean;
  /** The small pet that follows the learner on every screen. */
  petBuddy: boolean;
  /** The pet tells jokes now and then. */
  petJokes: boolean;
  /** Daily session length in minutes (10–20). */
  dailyMinutes: number;
  /** The first-visit welcome guide has been shown (or skipped). */
  onboardingDone: boolean;
  /** Show every section from the start instead of unlocking them with lessons. */
  showAllFeatures: boolean;
  /**
   * Features whose "new feature" note has been shown, and features the
   * learner has opened (clears the "New" dot). null until first computed, so
   * learners updating from an older version are not shown every note at once.
   */
  featuresAnnounced: string[] | null;
  featuresSeen: string[] | null;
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
  readingRomaji: 'auto',
  readingFurigana: 'auto',
  readingTranslation: 'auto',
  readingVocab: true,
  readingGrammar: true,
  readingNotes: true,
  hardMode: false,
  petEnabled: true,
  petInExercises: true,
  petCompact: false,
  petBuddy: true,
  petJokes: true,
  dailyMinutes: 15,
  onboardingDone: false,
  showAllFeatures: false,
  featuresAnnounced: null,
  featuresSeen: null,
};
