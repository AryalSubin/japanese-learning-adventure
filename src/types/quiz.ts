export type QuestionType =
  /** Show a kana, choose its romaji. */
  | 'kana-to-romaji'
  /** Show romaji, choose the kana. */
  | 'romaji-to-kana'
  /** Show a Japanese word, choose its meaning. */
  | 'word-to-meaning'
  /** Show a Japanese word or phrase, choose how it is read. */
  | 'reading';

export type PracticeMode =
  | 'recognition'
  | 'reverse'
  | 'mixed'
  | 'mistakes'
  | 'revision'
  | 'vocabulary'
  | 'reading'
  | 'speed'
  | 'perfect';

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
