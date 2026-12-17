import { BOOK_WORDS } from './natureWords';
import { EXTRA_WORDS } from './words';
import { applyPatch } from './patches';
import type { CurriculumModule, Lesson, WordCategory, WordItem } from '../../types/curriculum';

/**
 * Beginner vocabulary and first reading practice, written entirely in
 * hiragana. (Native writing uses kanji for many of these words; that comes in
 * a future Kanji module.) Romaji follows modified Hepburn; sentence spacing
 * is added for learners, as in children's books.
 */

const word = (
  id: string,
  kana: string,
  romaji: string,
  meaning: string,
  category: WordCategory,
  note?: string,
): WordItem =>
  applyPatch({
    kind: 'word',
    moduleId: 'vocabulary',
    id: `word-${id}`,
    kana,
    romaji,
    meaning,
    category,
    ...(note ? { note } : {}),
  });

export const ANIMAL_WORDS: readonly WordItem[] = [
  word('neko', 'ねこ', 'neko', 'cat', 'animals'),
  word('inu', 'いぬ', 'inu', 'dog', 'animals'),
  word('tori', 'とり', 'tori', 'bird', 'animals'),
  word('sakana', 'さかな', 'sakana', 'fish', 'animals'),
  word('usagi', 'うさぎ', 'usagi', 'rabbit', 'animals'),
  word('uma', 'うま', 'uma', 'horse', 'animals'),
];

export const NATURE_WORDS: readonly WordItem[] = [
  word('yama', 'やま', 'yama', 'mountain', 'nature'),
  word('kawa', 'かわ', 'kawa', 'river', 'nature'),
  word('umi', 'うみ', 'umi', 'sea', 'nature'),
  word('sora', 'そら', 'sora', 'sky', 'nature'),
  word('hana', 'はな', 'hana', 'flower', 'nature', 'はな can also mean "nose"; context (and pitch accent) tells them apart.'),
  word('ame', 'あめ', 'ame', 'rain', 'nature', 'あめ can also mean "candy"; pitch accent differs.'),
];

export const FOOD_WORDS: readonly WordItem[] = [
  word('sushi', 'すし', 'sushi', 'sushi', 'food'),
  word('mizu', 'みず', 'mizu', 'water', 'food'),
  word('ocha', 'おちゃ', 'ocha', '(green) tea', 'food'),
  word('gohan', 'ごはん', 'gohan', 'cooked rice; meal', 'food'),
  word('tamago', 'たまご', 'tamago', 'egg', 'food'),
  word('ringo', 'りんご', 'ringo', 'apple', 'food'),
];

export const PEOPLE_WORDS: readonly WordItem[] = [
  word('hito', 'ひと', 'hito', 'person', 'people'),
  word('tomodachi', 'ともだち', 'tomodachi', 'friend', 'people'),
  word('sensei', 'せんせい', 'sensei', 'teacher', 'people'),
  word('gakkou', 'がっこう', 'gakkō', 'school', 'places'),
  word('ie', 'いえ', 'ie', 'house, home', 'places'),
  word('eki', 'えき', 'eki', 'train station', 'places'),
];

export const GREETING_WORDS: readonly WordItem[] = [
  word('ohayou', 'おはよう', 'ohayō', 'good morning (casual)', 'greeting', 'Add ございます for the polite form: おはようございます.'),
  word('konnichiwa', 'こんにちは', 'konnichiwa', 'hello; good afternoon', 'greeting', 'The final は is read "wa".'),
  word('konbanwa', 'こんばんは', 'konbanwa', 'good evening', 'greeting', 'The final は is read "wa".'),
  word('arigatou', 'ありがとう', 'arigatō', 'thank you', 'greeting', 'Add ございます to be more polite.'),
  word('sayounara', 'さようなら', 'sayōnara', 'goodbye', 'greeting', 'Fairly formal; friends often say じゃあね (jā ne) instead.'),
  word('sumimasen', 'すみません', 'sumimasen', 'excuse me; sorry', 'greeting'),
];

export const SENTENCES: readonly WordItem[] = [
  word('kore-wa-neko', 'これは ねこ です。', 'kore wa neko desu.', 'This is a cat.', 'sentence', 'は (wa) marks the topic: "as for this…".'),
  word('watashi-gakusei', 'わたしは がくせい です。', 'watashi wa gakusei desu.', 'I am a student.', 'sentence'),
  word('yama-takai', 'やまは たかい です。', 'yama wa takai desu.', 'The mountain is tall.', 'sentence'),
  word('mizu-kudasai', 'みずを ください。', 'mizu o kudasai.', 'Water, please.', 'sentence', 'を (o) marks what you want; ください means "please give me".'),
  word('neko-suki', 'ねこが すき です。', 'neko ga suki desu.', 'I like cats.', 'sentence'),
  word('inu-doko', 'いぬは どこ ですか。', 'inu wa doko desu ka.', 'Where is the dog?', 'sentence', 'か at the end turns a sentence into a question.'),
];

const CH5 = 'ch5-kyoto-reading';

const vocabLesson = (id: string, title: string, summary: string, items: readonly WordItem[], intro?: string): Lesson => ({
  id,
  moduleId: 'vocabulary',
  chapterId: CH5,
  title,
  summary,
  type: 'vocab',
  itemIds: items.map((w) => w.id),
  ...(intro ? { intro } : {}),
});

const lessons: Lesson[] = [
  vocabLesson('v5-animals', 'Animals', 'ねこ いぬ とり…', ANIMAL_WORDS,
    'Time to read real words. Sound each one out character by character, then say it as a whole word.'),
  vocabLesson('v5-nature', 'Nature', 'やま かわ うみ…', NATURE_WORDS),
  vocabLesson('v5-food', 'Food and drink', 'すし みず おちゃ…', FOOD_WORDS),
  vocabLesson('v5-people', 'People and places', 'ひと ともだち がっこう…', PEOPLE_WORDS),
  vocabLesson('v5-greetings', 'Greetings', 'おはよう ありがとう…', GREETING_WORDS,
    'Everyday greetings. Several contain the rules from Chapter 4: long vowels and は read as "wa".'),
  {
    id: 'v5-reading', moduleId: 'vocabulary', chapterId: CH5, type: 'reading',
    title: 'First sentences', summary: 'これは ねこ です。',
    itemIds: SENTENCES.map((w) => w.id),
    intro: 'Short sentences using words you know. Spaces are added between words to help you; normal Japanese text has none. です (desu) is a polite "is/am/are".',
  },
  {
    id: 'v5-review', moduleId: 'vocabulary', chapterId: CH5, type: 'review',
    title: 'Kyoto reading challenge', summary: 'Every word and sentence',
    itemIds: [...ANIMAL_WORDS, ...NATURE_WORDS, ...FOOD_WORDS, ...PEOPLE_WORDS, ...GREETING_WORDS, ...SENTENCES].map((w) => w.id),
  },
];

export const vocabularyModule: CurriculumModule = {
  id: 'vocabulary',
  title: 'Beginner vocabulary',
  description: 'Your first Japanese words, greetings and sentences, all written in hiragana.',
  trackLabel: 'First words',
  unlockAfter: ['ch4-mountain-of-echoes'],
  items: [
    ...ANIMAL_WORDS, ...NATURE_WORDS, ...FOOD_WORDS, ...PEOPLE_WORDS, ...GREETING_WORDS, ...SENTENCES,
    ...BOOK_WORDS.map(applyPatch),
    ...EXTRA_WORDS,
  ],
  lessons,
  chapters: [
    {
      id: CH5, order: 5, moduleId: 'vocabulary', title: 'Vocabulary and reading', region: 'Kyoto Reading District', regionJa: 'きょうと',
      theme: 'city',
      description: 'Lantern-lit streets full of signs you can finally read: words, greetings and your first sentences.',
      lessonIds: lessons.map((l) => l.id),
      reward: { xp: 500, coins: 300, itemIds: ['card-kyoto', 'outfit-scholar'] },
    },
  ],
  quiz: { lessonQuestionCount: 12, passThreshold: 0.8, reviewMixRatio: 0.25 },
  revision: { sessionSize: 15 },
  requires: ['hiragana'],
};
