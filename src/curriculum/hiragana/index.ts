import type { Chapter, CurriculumModule, KanaItem, Lesson, LearningItem } from '../../types/curriculum';
import { BASIC_HIRAGANA } from './characters';
import { DAKUTEN_HIRAGANA } from './dakuten';
import { YOON_HIRAGANA } from './yoon';
import {
  EXCEPTION_RULES,
  EXCEPTION_WORDS,
  LONG_VOWEL_RULES,
  LONG_VOWEL_WORDS,
  PARTICLE_RULES,
  PARTICLE_WORDS,
  PUNCTUATION_ITEMS,
  SOKUON_RULES,
  SOKUON_WORDS,
} from './special';

const ids = (items: readonly LearningItem[]) => items.map((i) => i.id);
const rowIds = (items: readonly KanaItem[], ...rows: string[]) =>
  items.filter((i) => rows.includes(i.row)).map((i) => i.id);

const kanaLesson = (
  id: string,
  chapterId: string,
  title: string,
  summary: string,
  itemIds: string[],
  intro?: string,
): Lesson => ({ id, moduleId: 'hiragana', chapterId, title, summary, type: 'kana', itemIds, ...(intro ? { intro } : {}) });

// ── Chapter 1: Sakura Village, basic hiragana ──────────────────────────────
const CH1 = 'ch1-sakura-village';
const ch1Lessons: Lesson[] = [
  kanaLesson('h1-vowels', CH1, 'The five vowels', 'あ い う え お', rowIds(BASIC_HIRAGANA, 'a'),
    'Japanese has five vowel sounds, and every other sound is built on them. They are always short and clear, never sliding like English vowels.'),
  kanaLesson('h1-k', CH1, 'The K row', 'か き く け こ', rowIds(BASIC_HIRAGANA, 'k'),
    'Each row adds one consonant to the five vowels. Add k and you get ka, ki, ku, ke, ko.'),
  kanaLesson('h1-s', CH1, 'The S row', 'さ し す せ そ', rowIds(BASIC_HIRAGANA, 's'),
    'The S row has one surprise: し is "shi", not "si".'),
  kanaLesson('h1-t', CH1, 'The T row', 'た ち つ て と', rowIds(BASIC_HIRAGANA, 't'),
    'The T row has two special spellings: ち is "chi" and つ is "tsu".'),
  kanaLesson('h1-n', CH1, 'The N row', 'な に ぬ ね の', rowIds(BASIC_HIRAGANA, 'n'),
    'Four of these have loops or curls. Watch the endings closely: they are what tells ぬ from め later on.'),
  kanaLesson('h1-h', CH1, 'The H row', 'は ひ ふ へ ほ', rowIds(BASIC_HIRAGANA, 'h'),
    'ふ is the special one here: a soft "fu" made with your lips, not your teeth.'),
  kanaLesson('h1-m', CH1, 'The M row', 'ま み む め も', rowIds(BASIC_HIRAGANA, 'm')),
  kanaLesson('h1-y', CH1, 'The Y row', 'や ゆ よ', rowIds(BASIC_HIRAGANA, 'y'),
    'Only three characters live in the Y row. They will come back in small form in Chapter 3.'),
  kanaLesson('h1-r', CH1, 'The R row', 'ら り る れ ろ', rowIds(BASIC_HIRAGANA, 'r'),
    'The Japanese r is a quick tap of the tongue: somewhere between r, l and d.'),
  kanaLesson('h1-wn', CH1, 'わ, を and ん', 'わ を ん', [...rowIds(BASIC_HIRAGANA, 'w'), ...rowIds(BASIC_HIRAGANA, 'n-final')],
    'The last three basic characters. を sounds just like お and is used as a particle; ん is the only consonant that stands alone.'),
  {
    id: 'h1-review', moduleId: 'hiragana', chapterId: CH1, type: 'review',
    title: 'Village festival challenge', summary: 'All 46 basic characters',
    itemIds: ids(BASIC_HIRAGANA),
  },
];

// ── Chapter 2: Whispering Forest, dakuten & handakuten ─────────────────────
const CH2 = 'ch2-whispering-forest';
const VOICING_INTRO =
  'Two small marks (゛, called dakuten) on the top right voice the consonant. Your throat buzzes: k → g, s → z, t → d, h → b. A small circle (゜, handakuten) turns h into p.';
const ch2Lessons: Lesson[] = [
  kanaLesson('h2-g', CH2, 'G sounds', 'が ぎ ぐ げ ご', rowIds(DAKUTEN_HIRAGANA, 'g'), VOICING_INTRO),
  kanaLesson('h2-z', CH2, 'Z sounds', 'ざ じ ず ぜ ぞ', rowIds(DAKUTEN_HIRAGANA, 'z'),
    'Voicing the S row gives za, ji, zu, ze, zo. Just like し is "shi", じ is "ji".'),
  kanaLesson('h2-d', CH2, 'D sounds', 'だ ぢ づ で ど', rowIds(DAKUTEN_HIRAGANA, 'd'),
    'ぢ and づ sound exactly like じ and ず. They are rare, and appear mostly in compound words.'),
  kanaLesson('h2-b', CH2, 'B sounds', 'ば び ぶ べ ぼ', rowIds(DAKUTEN_HIRAGANA, 'b'),
    'Dakuten on the H row gives b sounds, not v.'),
  kanaLesson('h2-p', CH2, 'P sounds', 'ぱ ぴ ぷ ぺ ぽ', rowIds(DAKUTEN_HIRAGANA, 'p'),
    'The small circle (handakuten) only appears on the H row, and turns it into p.'),
  {
    id: 'h2-review', moduleId: 'hiragana', chapterId: CH2, type: 'review',
    title: 'Forest echo challenge', summary: 'All 25 voiced characters',
    itemIds: ids(DAKUTEN_HIRAGANA),
  },
];

// ── Chapter 3: Ancient Temple, yōon ────────────────────────────────────────
const CH3 = 'ch3-ancient-temple';
const YOON_INTRO =
  'Add a small ゃ, ゅ or ょ after an i-sound character (き, し, ち…) and the two merge into one quick beat: き + ゃ = きゃ (kya). Write the small kana about half size, in the lower left of its square.';
const ch3Lessons: Lesson[] = [
  kanaLesson('h3-ky-sh', CH3, 'Kya and sha', 'きゃ きゅ きょ しゃ しゅ しょ', rowIds(YOON_HIRAGANA, 'ky', 'sh'), YOON_INTRO),
  kanaLesson('h3-ch-ny', CH3, 'Cha and nya', 'ちゃ ちゅ ちょ にゃ にゅ にょ', rowIds(YOON_HIRAGANA, 'ch', 'ny')),
  kanaLesson('h3-hy-my', CH3, 'Hya and mya', 'ひゃ ひゅ ひょ みゃ みゅ みょ', rowIds(YOON_HIRAGANA, 'hy', 'my')),
  kanaLesson('h3-ry-gy', CH3, 'Rya and gya', 'りゃ りゅ りょ ぎゃ ぎゅ ぎょ', rowIds(YOON_HIRAGANA, 'ry', 'gy')),
  kanaLesson('h3-j-by', CH3, 'Ja and bya', 'じゃ じゅ じょ びゃ びゅ びょ', rowIds(YOON_HIRAGANA, 'j', 'by'),
    'じゃ, じゅ, じょ are "ja, ju, jo", with no y. The rare ぢゃ, ぢゅ, ぢょ sound the same.'),
  kanaLesson('h3-py', CH3, 'Pya', 'ぴゃ ぴゅ ぴょ', rowIds(YOON_HIRAGANA, 'py')),
  {
    id: 'h3-review', moduleId: 'hiragana', chapterId: CH3, type: 'review',
    title: 'Temple bell challenge', summary: 'All 33 combinations',
    itemIds: ids(YOON_HIRAGANA),
  },
];

// ── Chapter 4: Mountain of Echoes, pronunciation rules ─────────────────────
const CH4 = 'ch4-mountain-of-echoes';
const ch4Lessons: Lesson[] = [
  {
    id: 'h4-sokuon', moduleId: 'hiragana', chapterId: CH4, type: 'rule',
    title: 'The small っ', summary: 'Double consonants', itemIds: ids(SOKUON_WORDS), rules: SOKUON_RULES,
  },
  {
    id: 'h4-long', moduleId: 'hiragana', chapterId: CH4, type: 'rule',
    title: 'Long vowels', summary: 'ā ii ū ē ō', itemIds: ids(LONG_VOWEL_WORDS), rules: LONG_VOWEL_RULES,
  },
  {
    id: 'h4-particles', moduleId: 'hiragana', chapterId: CH4, type: 'rule',
    title: 'Particles and punctuation', summary: 'は へ を 。、「」',
    itemIds: [...ids(PARTICLE_WORDS), ...ids(PUNCTUATION_ITEMS)], rules: PARTICLE_RULES,
  },
  {
    id: 'h4-exceptions', moduleId: 'hiragana', chapterId: CH4, type: 'rule',
    title: 'Sounds that change', summary: 'Whispered vowels and ん', itemIds: ids(EXCEPTION_WORDS), rules: EXCEPTION_RULES,
  },
  {
    id: 'h4-review', moduleId: 'hiragana', chapterId: CH4, type: 'review',
    title: 'Echo summit challenge', summary: 'Read every rule aloud',
    itemIds: [...ids(SOKUON_WORDS), ...ids(LONG_VOWEL_WORDS), ...ids(PARTICLE_WORDS), ...ids(EXCEPTION_WORDS)],
  },
];

const chapters: Chapter[] = [
  {
    id: CH1, order: 1, moduleId: 'hiragana', title: 'Basic hiragana', region: 'Sakura Village', regionJa: 'さくらむら',
    theme: 'village',
    description: 'Learn the 46 basic characters among the cherry trees of a quiet village.',
    lessonIds: ch1Lessons.map((l) => l.id),
    reward: { xp: 300, coins: 150, itemIds: ['card-sakura-village', 'deco-stone-lantern'] },
  },
  {
    id: CH2, order: 2, moduleId: 'hiragana', title: 'Dakuten and handakuten', region: 'Whispering Forest', regionJa: 'ささやきのもり',
    theme: 'forest',
    description: 'Two small marks and a circle give the forest its voice: g, z, d, b and p sounds.',
    lessonIds: ch2Lessons.map((l) => l.id),
    reward: { xp: 300, coins: 150, itemIds: ['card-whispering-forest', 'acc-leaf-crown'] },
  },
  {
    id: CH3, order: 3, moduleId: 'hiragana', title: 'Yōon combinations', region: 'Ancient Temple', regionJa: 'ふるいてら',
    theme: 'temple',
    description: 'Small ゃ ゅ ょ blend two characters into one beat inside the temple halls.',
    lessonIds: ch3Lessons.map((l) => l.id),
    reward: { xp: 350, coins: 200, itemIds: ['card-ancient-temple', 'deco-bonsai'] },
  },
  {
    id: CH4, order: 4, moduleId: 'hiragana', title: 'Pronunciation rules', region: 'Mountain of Echoes', regionJa: 'こだまやま',
    theme: 'mountain',
    description: 'Double consonants, long vowels and particles, practised where the mountain echoes back.',
    lessonIds: ch4Lessons.map((l) => l.id),
    reward: { xp: 400, coins: 250, itemIds: ['card-mountain-echoes', 'env-winter'] },
  },
];

export const HIRAGANA_ITEMS: readonly LearningItem[] = [
  ...BASIC_HIRAGANA,
  ...DAKUTEN_HIRAGANA,
  ...YOON_HIRAGANA,
  ...SOKUON_WORDS,
  ...LONG_VOWEL_WORDS,
  ...PARTICLE_WORDS,
  ...PUNCTUATION_ITEMS,
  ...EXCEPTION_WORDS,
];

export const hiraganaModule: CurriculumModule = {
  id: 'hiragana',
  title: 'Hiragana',
  description: 'The phonetic script every Japanese learner starts with: 46 basic characters, voiced sounds, combinations and pronunciation rules.',
  items: HIRAGANA_ITEMS,
  lessons: [...ch1Lessons, ...ch2Lessons, ...ch3Lessons, ...ch4Lessons],
  chapters,
  quiz: { lessonQuestionCount: 12, passThreshold: 0.8, reviewMixRatio: 0.25 },
  revision: { sessionSize: 15 },
  requires: [],
};

export { BASIC_HIRAGANA, DAKUTEN_HIRAGANA, YOON_HIRAGANA };
