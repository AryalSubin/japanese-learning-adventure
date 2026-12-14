import type { ExampleWord, KanaItem } from '../../types/curriculum';

/**
 * Yōon: an i-column kana followed by a small ゃ, ゅ or ょ, read as one beat
 * (one mora). き + ゃ = きゃ (kya), not "ki-ya".
 *
 * All 33 standard combinations are included (21 plain + 12 voiced/semi-voiced).
 * ぢゃ/ぢゅ/ぢょ exist but are very rare and sound identical to じゃ/じゅ/じょ,
 * so they are mentioned in the lesson text rather than drilled.
 *
 * Long vowels (ū, ō) appear in a few examples because some combinations
 * almost never occur without them; each such example carries a note.
 */

const LONG_U = 'The macron in ū marks a long vowel (written with an extra う), taught in Chapter 4.';
const LONG_O = 'The macron in ō marks a long vowel (written with an extra う), taught in Chapter 4.';
const SOKUON = 'The small っ doubles the next consonant (Chapter 4).';

interface YoonSpec {
  kana: string;
  romaji: string;
  base: string;
  row: string;
  examples: ExampleWord[];
  pronunciation?: string;
}

const yoon = (s: YoonSpec): KanaItem => ({
  kind: 'kana',
  moduleId: 'hiragana',
  id: `hira-${s.romaji}`,
  kana: s.kana,
  romaji: s.romaji,
  group: 'yoon',
  row: s.row,
  baseId: s.base,
  pronunciation:
    s.pronunciation ??
    `One quick beat: "${s.romaji}". Glide straight from the consonant into "${s.romaji.slice(-2)}" without a separate "i" sound.`,
  examples: s.examples,
});

export const YOON_HIRAGANA: readonly KanaItem[] = [
  // き
  yoon({ kana: 'きゃ', romaji: 'kya', base: 'hira-ki', row: 'ky', examples: [
    { kana: 'きゃく', romaji: 'kyaku', meaning: 'guest, customer' },
  ] }),
  yoon({ kana: 'きゅ', romaji: 'kyu', base: 'hira-ki', row: 'ky', examples: [
    { kana: 'きゅうり', romaji: 'kyūri', meaning: 'cucumber', note: LONG_U },
  ] }),
  yoon({ kana: 'きょ', romaji: 'kyo', base: 'hira-ki', row: 'ky', examples: [
    { kana: 'きょねん', romaji: 'kyonen', meaning: 'last year' },
  ] }),
  // し
  yoon({ kana: 'しゃ', romaji: 'sha', base: 'hira-shi', row: 'sh', pronunciation: 'Like "sha" in "shark", as one beat.', examples: [
    { kana: 'しゃしん', romaji: 'shashin', meaning: 'photograph' },
  ] }),
  yoon({ kana: 'しゅ', romaji: 'shu', base: 'hira-shi', row: 'sh', pronunciation: 'Like "shoe", but short.', examples: [
    { kana: 'しゅみ', romaji: 'shumi', meaning: 'hobby' },
  ] }),
  yoon({ kana: 'しょ', romaji: 'sho', base: 'hira-shi', row: 'sh', pronunciation: 'Like "show" without the w glide.', examples: [
    { kana: 'しょくじ', romaji: 'shokuji', meaning: 'meal' },
  ] }),
  // ち
  yoon({ kana: 'ちゃ', romaji: 'cha', base: 'hira-chi', row: 'ch', pronunciation: 'Like "cha" in "charm", as one beat.', examples: [
    { kana: 'おちゃ', romaji: 'ocha', meaning: '(green) tea' },
  ] }),
  yoon({ kana: 'ちゅ', romaji: 'chu', base: 'hira-chi', row: 'ch', pronunciation: 'Like "choo", but short.', examples: [
    { kana: 'ちゅうい', romaji: 'chūi', meaning: 'caution, attention', note: LONG_U },
  ] }),
  yoon({ kana: 'ちょ', romaji: 'cho', base: 'hira-chi', row: 'ch', pronunciation: 'Like "cho" in "chore" without the r.', examples: [
    { kana: 'ちょきん', romaji: 'chokin', meaning: 'savings' },
  ] }),
  // に
  yoon({ kana: 'にゃ', romaji: 'nya', base: 'hira-ni', row: 'ny', examples: [
    { kana: 'こんにゃく', romaji: 'konnyaku', meaning: 'konjac jelly' },
  ] }),
  yoon({ kana: 'にゅ', romaji: 'nyu', base: 'hira-ni', row: 'ny', examples: [
    { kana: 'にゅうがく', romaji: 'nyūgaku', meaning: 'entering a school', note: LONG_U },
  ] }),
  yoon({ kana: 'にょ', romaji: 'nyo', base: 'hira-ni', row: 'ny', examples: [
    { kana: 'にょろにょろ', romaji: 'nyoronyoro', meaning: 'wriggling (like a snake)' },
  ] }),
  // ひ
  yoon({ kana: 'ひゃ', romaji: 'hya', base: 'hira-hi', row: 'hy', examples: [
    { kana: 'ひゃく', romaji: 'hyaku', meaning: 'hundred' },
  ] }),
  yoon({ kana: 'ひゅ', romaji: 'hyu', base: 'hira-hi', row: 'hy', examples: [
    { kana: 'ひゅうひゅう', romaji: 'hyūhyū', meaning: 'whistling (of the wind)', note: LONG_U },
  ] }),
  yoon({ kana: 'ひょ', romaji: 'hyo', base: 'hira-hi', row: 'hy', examples: [
    { kana: 'ひょう', romaji: 'hyō', meaning: 'leopard; hail', note: LONG_O },
  ] }),
  // み
  yoon({ kana: 'みゃ', romaji: 'mya', base: 'hira-mi', row: 'my', examples: [
    { kana: 'みゃく', romaji: 'myaku', meaning: 'pulse' },
  ] }),
  yoon({ kana: 'みゅ', romaji: 'myu', base: 'hira-mi', row: 'my', examples: [] ,
    pronunciation: 'One quick beat: "myu", as in "music". Very rare in native words; it appears mostly in loanwords, which are written in katakana.' }),
  yoon({ kana: 'みょ', romaji: 'myo', base: 'hira-mi', row: 'my', examples: [
    { kana: 'みょうじ', romaji: 'myōji', meaning: 'family name', note: LONG_O },
  ] }),
  // り
  yoon({ kana: 'りゃ', romaji: 'rya', base: 'hira-ri', row: 'ry', examples: [
    { kana: 'りゃくご', romaji: 'ryakugo', meaning: 'abbreviation' },
  ] }),
  yoon({ kana: 'りゅ', romaji: 'ryu', base: 'hira-ri', row: 'ry', examples: [
    { kana: 'りゅう', romaji: 'ryū', meaning: 'dragon', note: LONG_U },
  ] }),
  yoon({ kana: 'りょ', romaji: 'ryo', base: 'hira-ri', row: 'ry', examples: [
    { kana: 'りょこう', romaji: 'ryokō', meaning: 'travel, trip', note: LONG_O },
  ] }),
  // ぎ
  yoon({ kana: 'ぎゃ', romaji: 'gya', base: 'hira-gi', row: 'gy', examples: [
    { kana: 'ぎゃく', romaji: 'gyaku', meaning: 'reverse, opposite' },
  ] }),
  yoon({ kana: 'ぎゅ', romaji: 'gyu', base: 'hira-gi', row: 'gy', examples: [
    { kana: 'ぎゅうにゅう', romaji: 'gyūnyū', meaning: 'milk', note: LONG_U },
  ] }),
  yoon({ kana: 'ぎょ', romaji: 'gyo', base: 'hira-gi', row: 'gy', examples: [
    { kana: 'きんぎょ', romaji: 'kingyo', meaning: 'goldfish' },
  ] }),
  // じ
  yoon({ kana: 'じゃ', romaji: 'ja', base: 'hira-ji', row: 'j', pronunciation: 'Like "ja" in "jar", as one beat. (ぢゃ is pronounced the same but is very rare.)', examples: [
    { kana: 'じゃま', romaji: 'jama', meaning: 'hindrance, in the way' },
  ] }),
  yoon({ kana: 'じゅ', romaji: 'ju', base: 'hira-ji', row: 'j', pronunciation: 'Like "ju" in "juice", but short.', examples: [
    { kana: 'じゅく', romaji: 'juku', meaning: 'cram school' },
  ] }),
  yoon({ kana: 'じょ', romaji: 'jo', base: 'hira-ji', row: 'j', pronunciation: 'Like "jo" in "jog".', examples: [
    { kana: 'じょせい', romaji: 'josei', meaning: 'woman' },
  ] }),
  // び
  yoon({ kana: 'びゃ', romaji: 'bya', base: 'hira-bi', row: 'by', examples: [
    { kana: 'さんびゃく', romaji: 'sanbyaku', meaning: 'three hundred' },
  ] }),
  yoon({ kana: 'びゅ', romaji: 'byu', base: 'hira-bi', row: 'by', examples: [],
    pronunciation: 'One quick beat: "byu", as in "beautiful". Rare in native words; mostly found in loanwords written in katakana.' }),
  yoon({ kana: 'びょ', romaji: 'byo', base: 'hira-bi', row: 'by', examples: [
    { kana: 'びょういん', romaji: 'byōin', meaning: 'hospital', note: LONG_O },
  ] }),
  // ぴ
  yoon({ kana: 'ぴゃ', romaji: 'pya', base: 'hira-pi', row: 'py', examples: [
    { kana: 'はっぴゃく', romaji: 'happyaku', meaning: 'eight hundred', note: SOKUON },
  ] }),
  yoon({ kana: 'ぴゅ', romaji: 'pyu', base: 'hira-pi', row: 'py', examples: [
    { kana: 'ぴゅう', romaji: 'pyū', meaning: 'whoosh (sound of a gust)', note: LONG_U },
  ] }),
  yoon({ kana: 'ぴょ', romaji: 'pyo', base: 'hira-pi', row: 'py', examples: [
    { kana: 'ぴょんぴょん', romaji: 'pyonpyon', meaning: 'hopping, skipping' },
  ] }),
];

/** Small kana used for writing practice only (not quiz items on their own). */
export const SMALL_KANA = ['ゃ', 'ゅ', 'ょ', 'っ'] as const;
