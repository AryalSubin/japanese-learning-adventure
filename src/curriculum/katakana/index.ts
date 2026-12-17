import type { Chapter, CurriculumModule, KanaItem, Lesson, LearningItem, RuleSection, WordItem } from '../../types/curriculum';
import { BASIC_KATAKANA, DAKUTEN_KATAKANA, EXTENDED_KATAKANA, YOON_KATAKANA } from './characters';

/**
 * Katakana course. It follows the hiragana course's shape (rows → voiced →
 * combinations), then adds what katakana needs most: the long-vowel bar ー,
 * small ッ, look-alike characters, extended sounds for foreign words, and
 * real loanword reading.
 */

const ids = (items: readonly LearningItem[]) => items.map((i) => i.id);
const rowIds = (items: readonly KanaItem[], ...rows: string[]) => items.filter((i) => rows.includes(i.row)).map((i) => i.id);

const practice = (id: string, kana: string, romaji: string, meaning: string, readingDistractors: string[], note?: string): WordItem => ({
  kind: 'word',
  moduleId: 'katakana',
  id: `kt-rule-${id}`,
  kana,
  romaji,
  meaning,
  category: 'rule-practice',
  readingDistractors,
  questionTypes: ['reading', 'word-to-meaning'],
  loanword: true,
  ...(note ? { note } : {}),
});

export const LONG_BAR_WORDS: readonly WordItem[] = [
  practice('kohi', 'コーヒー', 'kōhī', 'coffee', ['kohi', 'kōhi', 'kohī']),
  practice('keki', 'ケーキ', 'kēki', 'cake', ['keki', 'kēke', 'keiki']),
  practice('noto', 'ノート', 'nōto', 'notebook', ['noto', 'nōte', 'nauto']),
  practice('supa', 'スーパー', 'sūpā', 'supermarket', ['supa', 'sūpa', 'supā']),
  practice('biru', 'ビール', 'bīru', 'beer', ['biru', 'bēru', 'bīrū'], 'Compare ビル (biru, building): the bar changes the word.'),
  practice('boru', 'ボール', 'bōru', 'ball', ['boru', 'bōrū', 'bāru']),
];

export const SMALL_TSU_WORDS: readonly WordItem[] = [
  practice('beddo', 'ベッド', 'beddo', 'bed', ['bedo', 'betsudo', 'beddō']),
  practice('kappu', 'カップ', 'kappu', 'cup', ['kapu', 'katsupu', 'kappū']),
  practice('chiketto', 'チケット', 'chiketto', 'ticket', ['chiketo', 'chikettsu', 'chiketsuto']),
  practice('netto', 'ネット', 'netto', 'the internet; net', ['neto', 'nettsu', 'netsuto']),
  practice('kukki', 'クッキー', 'kukkī', 'cookie', ['kukī', 'kukki', 'kutsukī']),
  practice('sakka', 'サッカー', 'sakkā', 'soccer, football', ['sakā', 'sakka', 'satsukā']),
];

export const LOOKALIKE_WORDS: readonly WordItem[] = [
  practice('shitsu', 'シーツ', 'shītsu', 'bed sheet', ['tsīshi', 'shīshi', 'tsūtsu'], 'シ (shi) rises like a smile; ツ (tsu) falls like drops.'),
  practice('sosu', 'ソース', 'sōsu', 'sauce', ['nōsu', 'sōshi', 'tsūsu'], 'ソ (so) falls from the top; ン (n) rises from the bottom.'),
  practice('tsua', 'ツアー', 'tsuā', 'tour', ['shiā', 'sōā', 'tsuyā']),
  practice('memo', 'メモ', 'memo', 'memo, note', ['nomo', 'name', 'meme'], 'メ (me) is a cross; ノ (no) is a single sweep; ナ (na) has a flat line.'),
  practice('koara', 'コアラ', 'koara', 'koala', ['yuara', 'roara', 'koawa'], 'コ (ko) is open on the left; ユ (yu) has a long base; ロ (ro) is closed.'),
  practice('kurasu', 'クラス', 'kurasu', 'class', ['kerasu', 'tarasu', 'kufusu'], 'ク (ku), ケ (ke) and タ (ta): count the strokes.'),
];

const LONG_RULES: readonly RuleSection[] = [
  {
    heading: 'The long-vowel bar ー',
    body: 'In katakana, a long vowel is written with a bar, ー, instead of an extra vowel. It stretches the vowel before it to two beats: コ (ko) → コー (kō). In vertical writing the bar is written vertically.',
    examples: [
      { kana: 'コーヒー', romaji: 'kōhī', meaning: 'coffee' },
      { kana: 'ケーキ', romaji: 'kēki', meaning: 'cake' },
      { kana: 'スーパー', romaji: 'sūpā', meaning: 'supermarket' },
    ],
  },
  {
    heading: 'The bar changes meaning',
    body: 'Length matters as much as the letters. ビル (biru) is a building, ビール (bīru) is beer. Hold the long vowel for a full extra beat.',
    examples: [
      { kana: 'ビル', romaji: 'biru', meaning: 'building' },
      { kana: 'ビール', romaji: 'bīru', meaning: 'beer' },
    ],
  },
];

const TSU_RULES: readonly RuleSection[] = [
  {
    heading: 'Small ッ doubles the next consonant',
    body: 'A small ッ works exactly like hiragana っ: a short pause, then the next consonant is doubled. Write it about half size, low in its square. Many English words with a short, clipped vowel get one: bed → ベッド.',
    examples: [
      { kana: 'ベッド', romaji: 'beddo', meaning: 'bed' },
      { kana: 'カップ', romaji: 'kappu', meaning: 'cup' },
      { kana: 'チケット', romaji: 'chiketto', meaning: 'ticket' },
    ],
  },
];

const LOOKALIKE_RULES: readonly RuleSection[] = [
  {
    heading: 'シ shi and ツ tsu',
    body: 'シ: the two short strokes sit on the LEFT, and the long stroke rises from the bottom up, like a smile looking at the sky. ツ: the two short strokes sit along the TOP, and the long stroke falls from the top down, like drops of water.',
    examples: [
      { kana: 'シ', romaji: 'shi', meaning: 'dots on the left, stroke rises' },
      { kana: 'ツ', romaji: 'tsu', meaning: 'dots on top, stroke falls' },
    ],
  },
  {
    heading: 'ソ so and ン n',
    body: 'The same rule: ソ’s long stroke falls from the top; ン’s long stroke rises from the bottom left. ソ’s dot is above; ン’s dot is on the left.',
    examples: [
      { kana: 'ソ', romaji: 'so', meaning: 'stroke falls' },
      { kana: 'ン', romaji: 'n', meaning: 'stroke rises' },
    ],
  },
  {
    heading: 'ノ no, メ me and ナ na',
    body: 'ノ is a single sweep. メ adds a short stroke crossing it. ナ has a flat horizontal line crossed by a curved stroke.',
    examples: [
      { kana: 'ノ', romaji: 'no', meaning: 'one stroke' },
      { kana: 'メ', romaji: 'me', meaning: 'a slanted cross' },
      { kana: 'ナ', romaji: 'na', meaning: 'a flat line and a curve' },
    ],
  },
  {
    heading: 'ク ku, ケ ke and タ ta',
    body: 'ク is two strokes. タ is ク with a short stroke inside. ケ has a horizontal line with a separate leg falling from its middle.',
    examples: [
      { kana: 'ク', romaji: 'ku', meaning: 'two strokes' },
      { kana: 'タ', romaji: 'ta', meaning: 'ク plus an inner stroke' },
      { kana: 'ケ', romaji: 'ke', meaning: 'line with a falling leg' },
    ],
  },
  {
    heading: 'コ ko, ユ yu and ロ ro',
    body: 'コ is a box open on the left. ユ’s bottom line sticks out past the side. ロ is a closed box.',
    examples: [
      { kana: 'コ', romaji: 'ko', meaning: 'open box' },
      { kana: 'ユ', romaji: 'yu', meaning: 'long base' },
      { kana: 'ロ', romaji: 'ro', meaning: 'closed box' },
    ],
  },
];

const kanaLesson = (id: string, chapterId: string, title: string, summary: string, itemIds: string[], intro?: string): Lesson => ({
  id, moduleId: 'katakana', chapterId, title, summary, type: 'kana', itemIds, ...(intro ? { intro } : {}),
});

// ── Chapter K1: basic katakana ─────────────────────────────────────────────
const K1 = 'kt1-harbor';
const k1Lessons: Lesson[] = [
  kanaLesson('k1-vowels', K1, 'Katakana vowels', 'ア イ ウ エ オ', rowIds(BASIC_KATAKANA, 'a'),
    'Katakana has the same sounds as hiragana, with straighter, sharper strokes. It is used for loanwords (コーヒー, coffee), foreign names and places, and for emphasis. One new mark: the bar ー makes the vowel before it long, so コー is "kō".'),
  kanaLesson('k1-k', K1, 'Katakana K row', 'カ キ ク ケ コ', rowIds(BASIC_KATAKANA, 'k'),
    'Several of these look like their hiragana twins: カ/か, キ/き. Now you can read ココア (cocoa).'),
  kanaLesson('k1-s', K1, 'Katakana S row', 'サ シ ス セ ソ', rowIds(BASIC_KATAKANA, 's'),
    'Watch シ and ソ closely: their strokes go in different directions from ツ and ン, which come later.'),
  kanaLesson('k1-t', K1, 'Katakana T row', 'タ チ ツ テ ト', rowIds(BASIC_KATAKANA, 't'),
    'ツ (tsu) arrives: compare it with シ (shi). The dots of ツ sit on top and its long stroke falls.'),
  kanaLesson('k1-n', K1, 'Katakana N row', 'ナ ニ ヌ ネ ノ', rowIds(BASIC_KATAKANA, 'n')),
  kanaLesson('k1-h', K1, 'Katakana H row', 'ハ ヒ フ ヘ ホ', rowIds(BASIC_KATAKANA, 'h'),
    'ヘ looks just like hiragana へ. With ヒ and the bar you can read コーヒー.'),
  kanaLesson('k1-m', K1, 'Katakana M row', 'マ ミ ム メ モ', rowIds(BASIC_KATAKANA, 'm')),
  kanaLesson('k1-y', K1, 'Katakana Y row', 'ヤ ユ ヨ', rowIds(BASIC_KATAKANA, 'y')),
  kanaLesson('k1-r', K1, 'Katakana R row', 'ラ リ ル レ ロ', rowIds(BASIC_KATAKANA, 'r'),
    'English l and r both become the R row in katakana: hotel → ホテル, camera → カメラ.'),
  kanaLesson('k1-wn', K1, 'ワ, ヲ and ン', 'ワ ヲ ン', [...rowIds(BASIC_KATAKANA, 'w'), ...rowIds(BASIC_KATAKANA, 'n-final')],
    'ン is everywhere in loanwords (レモン, ワイン). ヲ is almost never used: the particle is written in hiragana.'),
  {
    id: 'k1-review', moduleId: 'katakana', chapterId: K1, type: 'review',
    title: 'Harbor sign challenge', summary: 'All 46 basic katakana', itemIds: ids(BASIC_KATAKANA),
  },
];

// ── Chapter K2: voiced katakana and combinations ───────────────────────────
const K2 = 'kt2-market';
const k2Lessons: Lesson[] = [
  kanaLesson('k2-g', K2, 'Voiced G', 'ガ ギ グ ゲ ゴ', rowIds(DAKUTEN_KATAKANA, 'g'),
    'The same two marks ゛ voice katakana too: カ → ガ. Everything you learned for hiragana carries over.'),
  kanaLesson('k2-z', K2, 'Voiced Z', 'ザ ジ ズ ゼ ゾ', rowIds(DAKUTEN_KATAKANA, 'z')),
  kanaLesson('k2-d', K2, 'Voiced D', 'ダ ヂ ヅ デ ド', rowIds(DAKUTEN_KATAKANA, 'd'),
    'ヂ and ヅ are very rare in katakana. デ and ド are everywhere: デザイン, ドア.'),
  kanaLesson('k2-b', K2, 'Voiced B', 'バ ビ ブ ベ ボ', rowIds(DAKUTEN_KATAKANA, 'b'),
    'English v usually becomes the B row: television → テレビ.'),
  kanaLesson('k2-p', K2, 'P sounds', 'パ ピ プ ペ ポ', rowIds(DAKUTEN_KATAKANA, 'p')),
  kanaLesson('k2-yoon1', K2, 'Combinations 1', 'キャ シャ チャ ニャ ヒャ', rowIds(YOON_KATAKANA, 'ky', 'sh', 'ch', 'ny', 'hy'),
    'Small ャ ュ ョ combine with the i-column just like in hiragana: キャ = kya, シャ = sha.'),
  kanaLesson('k2-yoon2', K2, 'Combinations 2', 'ミャ リャ ギャ ジャ ビャ ピャ', rowIds(YOON_KATAKANA, 'my', 'ry', 'gy', 'j', 'by', 'py')),
  {
    id: 'k2-review', moduleId: 'katakana', chapterId: K2, type: 'review',
    title: 'Market stall challenge', summary: 'Voiced sounds and combinations',
    itemIds: [...ids(DAKUTEN_KATAKANA).filter((id) => id !== 'kata-dji' && id !== 'kata-dzu'), ...ids(YOON_KATAKANA)],
  },
];

// ── Chapter K3: loanword lab ───────────────────────────────────────────────
const K3 = 'kt3-loanword-lab';
const vocabLesson = (id: string, title: string, summary: string, itemIds: string[], intro?: string): Lesson => ({
  id, moduleId: 'katakana', chapterId: K3, title, summary, type: 'vocab', itemIds, ...(intro ? { intro } : {}),
});
const k3Lessons: Lesson[] = [
  {
    id: 'k3-long', moduleId: 'katakana', chapterId: K3, type: 'rule',
    title: 'The long bar ー', summary: 'コーヒー ケーキ', itemIds: ids(LONG_BAR_WORDS), rules: LONG_RULES,
  },
  {
    id: 'k3-sokuon', moduleId: 'katakana', chapterId: K3, type: 'rule',
    title: 'Small ッ', summary: 'ベッド カップ', itemIds: ids(SMALL_TSU_WORDS), rules: TSU_RULES,
  },
  {
    id: 'k3-lookalikes', moduleId: 'katakana', chapterId: K3, type: 'rule',
    title: 'Look-alikes', summary: 'シ ツ ソ ン ノ メ', itemIds: ids(LOOKALIKE_WORDS), rules: LOOKALIKE_RULES,
  },
  kanaLesson('k3-extended', K3, 'Sounds for foreign words', 'ファ ティ ウィ チェ', ids(EXTENDED_KATAKANA),
    'Japanese adds small ァ ィ ゥ ェ ォ to write sounds it does not have natively: ファ (fa), ティ (ti), ウェ (we). You will meet them in words like カフェ and パーティー.'),
  vocabLesson('k3-food', 'Café menu', 'コーヒー パン ケーキ',
    ['nm-kohi', 'nm-pan', 'nm-keki', 'word-juusu', 'nm-ramen', 'nm-kare', 'nm-banana', 'nm-piza'],
    'Time to read a menu. Each word is the English (or Portuguese, French…) word, reshaped to fit Japanese sounds.'),
  vocabLesson('k3-everyday', 'Around town', 'テレビ ホテル トイレ',
    ['nm-terebi', 'nm-hoteru', 'word-toire', 'nm-basu', 'nm-takushi', 'word-konbini', 'word-resutoran', 'nm-kamera'],
    'Signs you will see everywhere in Japan. Some words are shortened: コンビニ comes from “convenience store”.'),
  vocabLesson('k3-world', 'Countries and names', 'アメリカ ネパール',
    ['nm-amerika', 'word-igirisu', 'word-furansu', 'nm-indo', 'word-nepaaru', 'nm-kanada', 'nm-doitsu', 'word-oosutoraria'],
    'Foreign countries, cities and people’s names are written in katakana. A few countries use kanji instead: 日本 (Japan), 中国 (China), 韓国 (South Korea).'),
  {
    id: 'k3-review', moduleId: 'katakana', chapterId: K3, type: 'review',
    title: 'Loanword lab challenge', summary: 'Read real katakana words',
    itemIds: [...ids(LONG_BAR_WORDS), ...ids(SMALL_TSU_WORDS), ...ids(LOOKALIKE_WORDS), ...ids(EXTENDED_KATAKANA)],
  },
];

const chapters: Chapter[] = [
  {
    id: K1, order: 6, moduleId: 'katakana', title: 'Basic katakana', region: 'Neon Harbor', regionJa: 'ネオンみなと',
    theme: 'city',
    description: 'The 46 basic katakana, read from shop signs and harbour posters.',
    lessonIds: k1Lessons.map((l) => l.id),
    reward: { xp: 300, coins: 150, itemIds: [] },
  },
  {
    id: K2, order: 7, moduleId: 'katakana', title: 'Voiced katakana and combinations', region: 'Night Market', regionJa: 'よるのいちば',
    theme: 'city',
    description: 'Dakuten, handakuten and small ャ ュ ョ: the sounds of a busy market.',
    lessonIds: k2Lessons.map((l) => l.id),
    reward: { xp: 300, coins: 150, itemIds: [] },
  },
  {
    id: K3, order: 8, moduleId: 'katakana', title: 'Loanword lab', region: 'Loanword Lab', regionJa: 'ことばラボ',
    theme: 'city',
    description: 'Long vowels, small ッ, look-alikes and foreign sounds: read real menus, signs and names.',
    lessonIds: k3Lessons.map((l) => l.id),
    reward: { xp: 400, coins: 250, itemIds: [] },
  },
];

export const KATAKANA_ITEMS: readonly LearningItem[] = [
  ...BASIC_KATAKANA,
  ...DAKUTEN_KATAKANA,
  ...YOON_KATAKANA,
  ...EXTENDED_KATAKANA,
  ...LONG_BAR_WORDS,
  ...SMALL_TSU_WORDS,
  ...LOOKALIKE_WORDS,
];

export const katakanaModule: CurriculumModule = {
  id: 'katakana',
  title: 'Katakana',
  trackLabel: 'Katakana',
  description: 'The second kana script: loanwords, foreign names, signs and emphasis. Same sounds as hiragana, new shapes.',
  items: KATAKANA_ITEMS,
  lessons: [...k1Lessons, ...k2Lessons, ...k3Lessons],
  chapters,
  quiz: { lessonQuestionCount: 12, passThreshold: 0.8, reviewMixRatio: 0.25 },
  revision: { sessionSize: 15 },
  requires: ['hiragana'],
  unlockAfter: ['ch1-sakura-village'],
};

export { BASIC_KATAKANA, DAKUTEN_KATAKANA, YOON_KATAKANA, EXTENDED_KATAKANA };
