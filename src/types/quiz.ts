export type QuestionType =
  /** Show a kana, choose its romaji. */
  | 'kana-to-romaji'
  /** Show romaji, choose the kana. */
  | 'romaji-to-kana'
  /** Show a Japanese word, choose its meaning. */
  | 'word-to-meaning'
  /** Show a Japanese word or phrase, choose how it is read. */
  | 'reading'
  /** Show an English meaning, choose the Japanese word. */
  | 'meaning-to-word'
  /** Loanword decoder: read a hiragana loanword and pick the English word (no romaji help). */
  | 'decode'
  /** Hear a word, choose how it is written. */
  | 'listen'
  /** Show a kanji, choose its meaning. */
  | 'kanji-meaning'
  /** Show a kanji, choose one of its readings. */
  | 'kanji-reading'
  /** Show a meaning, choose the kanji. */
  | 'meaning-kanji';

export type PracticeMode =
  | 'recognition'
  | 'reverse'
  | 'mixed'
  | 'mistakes'
  | 'revision'
  | 'vocabulary'
  | 'reading'
  | 'speed'
  | 'perfect'
  | 'today'
  | 'garden'
  | 'loanword'
  | 'listen'
  | 'katakana'
  | 'kanji';

export type QuizKind = 'lesson' | PracticeMode;

/** How much romaji help the learner gets. */
export type RomajiAssist = 'full' | 'hint' | 'none';

export interface QuizChoice {
  /** ID of the learning item this choice represents. */
  itemId: string;
  label: string;
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  itemId: string;
  /** Text shown as the prompt (kana, romaji or a word). */
  prompt: string;
  /** Optional reading hint shown according to the romaji-assist level. */
  hint?: string;
  choices: QuizChoice[];
  correctIndex: number;
  /** A second-chance question about the same item, asked later if this one is missed. */
  retry?: QuizQuestion;
  /** True for a second-chance question appended after a mistake. */
  isRetry?: boolean;
}

export interface AnswerRecord {
  questionId: string;
  itemId: string;
  type: QuestionType;
  chosenItemId: string;
  correct: boolean;
  /** Time to answer in ms, capped to avoid counting idle time. */
  responseMs: number;
  /** Whether the learner revealed the romaji hint. */
  usedHint: boolean;
}

export interface QuizResult {
  kind: QuizKind;
  lessonId?: string;
  startedAt: number;
  finishedAt: number;
  answers: AnswerRecord[];
  total: number;
  correct: number;
  accuracy: number;
  /** Measured, capped time spent answering. */
  activeMs: number;
  romajiAssist: RomajiAssist;
}
