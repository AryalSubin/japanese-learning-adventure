import type { KanaItem } from '../../types/curriculum';

/**
 * The 46 basic hiragana (gojūon), romanised in modified Hepburn.
 *
 * Example words were chosen so that, wherever possible, they use only
 * characters taught in the same lesson or earlier. Mnemonics are invented
 * memory aids and do not describe the historical origin of the characters
 * (hiragana developed from cursive forms of kanji).
 */

type BasicSpec = Omit<KanaItem, 'kind' | 'moduleId' | 'group' | 'id'> & { id?: string };

const basic = (spec: BasicSpec): KanaItem => ({
  kind: 'kana',
  moduleId: 'hiragana',
  group: 'basic',
  ...spec,
  id: spec.id ?? `hira-${spec.romaji}`,
});

export const BASIC_HIRAGANA: readonly KanaItem[] = [
  // ── Vowels ──────────────────────────────────────────────────────────────
  basic({
    kana: 'あ',
    romaji: 'a',
    row: 'a',
    pronunciation: 'Like the "a" in "father", but short and crisp.',
    mnemonic: {
      story: 'Spot a capital A hiding inside: the cross is the bar of the A, and the big swoop wraps around it. When you find it, say "Ah!"',
      emoji: '😮',
      shape: 'Cross on top, a long curve down through it, then a loop sweeping to the right. お looks similar but has a separate dash on the right.',
    },
    examples: [
      { kana: 'あい', romaji: 'ai', meaning: 'love' },
      { kana: 'あお', romaji: 'ao', meaning: 'blue' },
    ],
    confusables: ['hira-o', 'hira-me', 'hira-nu'],
  }),
  basic({
    kana: 'い',
    romaji: 'i',
    row: 'a',
    pronunciation: 'Like the "ee" in "see", but short.',
    mnemonic: {
      story: 'Two eels swimming side by side, saying "ee!"',
      emoji: '🐟',
      shape: 'Two short strokes: the left one is longer with a small hook. り is similar, but its right stroke is the long one.',
    },
    examples: [
      { kana: 'いえ', romaji: 'ie', meaning: 'house' },
      { kana: 'あい', romaji: 'ai', meaning: 'love' },
    ],
    confusables: ['hira-ri', 'hira-ko'],
  }),
  basic({
    kana: 'う',
    romaji: 'u',
    row: 'a',
    pronunciation: 'Like the "oo" in "food", but short and with relaxed, unrounded lips.',
    mnemonic: {
      story: 'Someone bent over with a sore tummy, groaning "ooh". The little dash is their head.',
      emoji: '😣',
      shape: 'A short dash on top and a curve below that bulges to the right. ら has a slanted left stroke instead of a flat dash.',
    },
    examples: [
      { kana: 'うえ', romaji: 'ue', meaning: 'up, above' },
      { kana: 'あう', romaji: 'au', meaning: 'to meet' },
    ],
    confusables: ['hira-ra', 'hira-tsu'],
  }),
  basic({
    kana: 'え',
    romaji: 'e',
    row: 'a',
    pronunciation: 'Like the "e" in "bed".',
    mnemonic: {
      story: 'An exotic bird with one feather on its head, strutting proudly: "Eh? Look at me!"',
      emoji: '🐦',
      shape: 'A dash on top, then one stroke that zig-zags down and ends with a flat tail. ん has no dash on top.',
    },
    examples: [
      { kana: 'え', romaji: 'e', meaning: 'picture, painting' },
      { kana: 'いえ', romaji: 'ie', meaning: 'house' },
    ],
    confusables: ['hira-n', 'hira-ra'],
  }),
  basic({
    kana: 'お',
    romaji: 'o',
    row: 'a',
    pronunciation: 'Like the "o" in "oh", but short, with no "w" glide at the end.',
    mnemonic: {
      story: 'A golfer swings the cross-shaped club and the ball flies off to the right: "Oh! What a shot!"',
      emoji: '⛳',
      shape: 'Like あ, but the third stroke is a separate small dash at the top right.',
    },
    examples: [
      { kana: 'あお', romaji: 'ao', meaning: 'blue' },
      { kana: 'うえ', romaji: 'ue', meaning: 'above' },
    ],
    confusables: ['hira-a', 'hira-su'],
  }),

  // ── K row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'か',
    romaji: 'ka',
    row: 'k',
    pronunciation: '"k" + "a", as in "car" without the r.',
    mnemonic: {
      story: 'A karate chop with a spark flying off to the right: "Ka!"',
      emoji: '🥋',
      shape: 'A bent stroke with a hook, a vertical stroke crossing it, and a small separate dash on the right. Without the dash it would look like the katakana カ.',
    },
    examples: [
      { kana: 'かお', romaji: 'kao', meaning: 'face' },
      { kana: 'あか', romaji: 'aka', meaning: 'red' },
    ],
    confusables: ['hira-ga', 'hira-ya'],
  }),
  basic({
    kana: 'き',
    romaji: 'ki',
    row: 'k',
    pronunciation: '"k" + "i", like "key".',
    mnemonic: {
      story: 'It is a key: two crossbars, a shaft and a bent bit at the bottom. "Ki" sounds like key.',
      emoji: '🔑',
      shape: 'Two horizontal strokes, a slanted vertical, and a separate curve at the bottom. さ has only one crossbar.',
    },
    examples: [
      { kana: 'かき', romaji: 'kaki', meaning: 'persimmon' },
      { kana: 'いき', romaji: 'iki', meaning: 'breath' },
    ],
    confusables: ['hira-sa', 'hira-chi', 'hira-ma'],
  }),
  basic({
    kana: 'く',
    romaji: 'ku',
    row: 'k',
    pronunciation: '"k" + "u", like "coo" but short.',
    mnemonic: {
      story: 'The open beak of a little bird going "coo, coo".',
      emoji: '🐤',
      shape: 'A single stroke shaped like "<". へ is wider and lies flat.',
    },
    examples: [
      { kana: 'きく', romaji: 'kiku', meaning: 'chrysanthemum; to listen' },
      { kana: 'いく', romaji: 'iku', meaning: 'to go' },
    ],
    confusables: ['hira-he', 'hira-shi'],
  }),
  basic({
    kana: 'け',
    romaji: 'ke',
    row: 'k',
    pronunciation: '"k" + "e", as in "kept".',
    mnemonic: {
      story: 'A keg of sake leaning against a fence post.',
      emoji: '🛢️',
      shape: 'A vertical stroke on the left, then a crossbar and a long vertical with a hook on the right. は adds a loop at the bottom.',
    },
    examples: [
      { kana: 'いけ', romaji: 'ike', meaning: 'pond' },
      { kana: 'こけ', romaji: 'koke', meaning: 'moss' },
    ],
    confusables: ['hira-ha', 'hira-ho'],
  }),
  basic({
    kana: 'こ',
    romaji: 'ko',
    row: 'k',
    pronunciation: '"k" + "o", as in "core" without the r.',
    mnemonic: {
      story: 'Two coins lying one above the other.',
      emoji: '🪙',
      shape: 'Two horizontal strokes; the top one hooks down at its end. に has an extra vertical on the left.',
    },
    examples: [
      { kana: 'ここ', romaji: 'koko', meaning: 'here' },
      { kana: 'こえ', romaji: 'koe', meaning: 'voice' },
    ],
    confusables: ['hira-ni', 'hira-i'],
  }),

  // ── S row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'さ',
    romaji: 'sa',
    row: 's',
    pronunciation: '"s" + "a", as in "sardine".',
    mnemonic: {
      story: 'A satellite dish with its antenna sticking up on top.',
      emoji: '📡',
      shape: 'One crossbar, a slanted stroke through it, and a separate curve below. き has two crossbars; ち curves the other way.',
    },
    examples: [
      { kana: 'あさ', romaji: 'asa', meaning: 'morning' },
      { kana: 'かさ', romaji: 'kasa', meaning: 'umbrella' },
    ],
    confusables: ['hira-ki', 'hira-chi'],
  }),
  basic({
    kana: 'し',
    romaji: 'shi',
    row: 's',
    pronunciation: 'Like "she", not "si". This is a special spelling: the S row has "shi", not "si".',
    mnemonic: {
      story: 'A fishing hook: she caught a fish!',
      emoji: '🎣',
      shape: 'One stroke straight down that curves up to the right. つ is a horizontal curve instead.',
    },
    examples: [
      { kana: 'しお', romaji: 'shio', meaning: 'salt' },
      { kana: 'しか', romaji: 'shika', meaning: 'deer' },
    ],
    confusables: ['hira-tsu', 'hira-ku'],
  }),
  basic({
    kana: 'す',
    romaji: 'su',
    row: 's',
    pronunciation: '"s" + "u". In everyday speech the u is often very soft, especially at the end of words.',
    mnemonic: {
      story: 'A swing hanging from a bar, looping around once as it swings: "su-u-wing".',
      emoji: '🪢',
      shape: 'A long crossbar, then a vertical stroke that makes a small loop and continues down. む loops at the left side instead.',
    },
    examples: [
      { kana: 'すし', romaji: 'sushi', meaning: 'sushi' },
      { kana: 'いす', romaji: 'isu', meaning: 'chair' },
    ],
    confusables: ['hira-mu', 'hira-o'],
  }),
  basic({
    kana: 'せ',
    romaji: 'se',
    row: 's',
    pronunciation: '"s" + "e", as in "set".',
    mnemonic: {
      story: 'A wide-open mouth saying "say!", with one sharp vampire tooth inside.',
      emoji: '🧛',
      shape: 'A long crossbar, a short vertical with a hook, and a long vertical that bends into a flat bottom. や is curvier and has a dash.',
    },
    examples: [
      { kana: 'せき', romaji: 'seki', meaning: 'seat' },
      { kana: 'あせ', romaji: 'ase', meaning: 'sweat' },
    ],
    confusables: ['hira-ya', 'hira-ke'],
  }),
  basic({
    kana: 'そ',
    romaji: 'so',
    row: 's',
    pronunciation: '"s" + "o", as in "sore" without the r.',
    mnemonic: {
      story: 'A singer\'s voice zig-zagging through a song: "so-o-o".',
      emoji: '🎵',
      shape: 'A single stroke: a small zig-zag on top, then a big curve down to the left. (Some fonts print it in two strokes; one stroke is the standard handwritten form.)',
    },
    examples: [
      { kana: 'そこ', romaji: 'soko', meaning: 'there' },
      { kana: 'うそ', romaji: 'uso', meaning: 'lie, untruth' },
    ],
    confusables: ['hira-ro', 'hira-te'],
  }),

  // ── T row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'た',
    romaji: 'ta',
    row: 't',
    pronunciation: '"t" + "a", as in "tar" without the r.',
    mnemonic: {
      story: 'Look closely and you can read the letters t and a side by side: "ta".',
      emoji: '🔤',
      shape: 'A cross on the left (like a t) and two short horizontal strokes on the right (like a small こ). な has a loop instead.',
    },
    examples: [
      { kana: 'たこ', romaji: 'tako', meaning: 'octopus' },
      { kana: 'した', romaji: 'shita', meaning: 'below, under' },
    ],
    confusables: ['hira-na', 'hira-ni'],
  }),
  basic({
    kana: 'ち',
    romaji: 'chi',
    row: 't',
    pronunciation: 'Like "chee" in "cheese", not "ti". The T row has "chi" and "tsu" as special spellings.',
    mnemonic: {
      story: 'A cheerleader proudly sticking out a round belly after eating too much cheese.',
      emoji: '🧀',
      shape: 'A crossbar and a stroke that curves out to the right like a backwards c. さ curves the opposite way.',
    },
    examples: [
      { kana: 'くち', romaji: 'kuchi', meaning: 'mouth' },
      { kana: 'ちかてつ', romaji: 'chikatetsu', meaning: 'subway' },
    ],
    confusables: ['hira-sa', 'hira-ra'],
  }),
  basic({
    kana: 'つ',
    romaji: 'tsu',
    row: 't',
    pronunciation: 'Like the "ts" at the end of "cats", followed by a short "u". Practise saying "cats-u".',
    mnemonic: {
      story: 'A tsunami wave curling over to the right.',
      emoji: '🌊',
      shape: 'One wide stroke curving over and down. し is vertical; a smaller っ is used for double consonants (Chapter 4).',
    },
    examples: [
      { kana: 'くつ', romaji: 'kutsu', meaning: 'shoes' },
      { kana: 'つくえ', romaji: 'tsukue', meaning: 'desk' },
    ],
    confusables: ['hira-shi', 'hira-u'],
  }),
  basic({
    kana: 'て',
    romaji: 'te',
    row: 't',
    pronunciation: '"t" + "e", as in "ten".',
    mnemonic: {
      story: 'An arm reaching out with an open hand. Handy fact: て actually means "hand" in Japanese.',
      emoji: '✋',
      shape: 'One stroke: a horizontal line that turns sharply and curves down to the left.',
    },
    examples: [
      { kana: 'て', romaji: 'te', meaning: 'hand' },
      { kana: 'たて', romaji: 'tate', meaning: 'vertical; shield' },
    ],
    confusables: ['hira-so'],
  }),
  basic({
    kana: 'と',
    romaji: 'to',
    row: 't',
    pronunciation: '"t" + "o", as in "tore" without the r.',
    mnemonic: {
      story: 'A toe with a thorn stuck in it. Ouch!',
      emoji: '🦶',
      shape: 'A short slanted stroke, then a curve that sweeps down and flattens out to the right.',
    },
    examples: [
      { kana: 'おと', romaji: 'oto', meaning: 'sound' },
      { kana: 'とけい', romaji: 'tokei', meaning: 'clock, watch' },
    ],
    confusables: ['hira-ko'],
  }),

  // ── N row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'な',
    romaji: 'na',
    row: 'n',
    pronunciation: '"n" + "a", as in "nap".',
    mnemonic: {
      story: 'A cross-shaped kite with a knotted tail: tie a "knot" (na).',
      emoji: '🪁',
      shape: 'A cross on the left, a short dash on the right, and a vertical with a loop at the bottom. た has two flat strokes instead of the loop.',
    },
    examples: [
      { kana: 'なつ', romaji: 'natsu', meaning: 'summer' },
      { kana: 'さかな', romaji: 'sakana', meaning: 'fish' },
    ],
    confusables: ['hira-ta', 'hira-ma'],
  }),
  basic({
    kana: 'に',
    romaji: 'ni',
    row: 'n',
    pronunciation: '"n" + "i", like "knee".',
    mnemonic: {
      story: 'A leg seen from the side, with a knee bent. "Ni" sounds like knee.',
      emoji: '🦵',
      shape: 'A vertical stroke on the left and two short horizontals on the right (like こ next to a post).',
    },
    examples: [
      { kana: 'にく', romaji: 'niku', meaning: 'meat' },
      { kana: 'かに', romaji: 'kani', meaning: 'crab' },
    ],
    confusables: ['hira-ko', 'hira-ta', 'hira-ke'],
  }),
  basic({
    kana: 'ぬ',
    romaji: 'nu',
    row: 'n',
    pronunciation: '"n" + "u", like "noo" but short.',
    mnemonic: {
      story: 'Noodles twisted around chopsticks, with a loop of noodle dangling at the end.',
      emoji: '🍜',
      shape: 'Like め, but with a small loop at the end. The loop means ぬ.',
    },
    examples: [
      { kana: 'いぬ', romaji: 'inu', meaning: 'dog' },
      { kana: 'ぬの', romaji: 'nuno', meaning: 'cloth' },
    ],
    confusables: ['hira-me', 'hira-ne'],
  }),
  basic({
    kana: 'ね',
    romaji: 'ne',
    row: 'n',
    pronunciation: '"n" + "e", as in "net".',
    mnemonic: {
      story: 'A cat (neko) sitting by a post, curling its tail into a loop.',
      emoji: '🐈',
      shape: 'A vertical stroke, then a zig-zag ending in a loop. れ ends with a kick-out; わ ends with a round belly.',
    },
    examples: [
      { kana: 'ねこ', romaji: 'neko', meaning: 'cat' },
      { kana: 'おかね', romaji: 'okane', meaning: 'money' },
    ],
    confusables: ['hira-re', 'hira-wa', 'hira-nu'],
  }),
  basic({
    kana: 'の',
    romaji: 'no',
    row: 'n',
    pronunciation: '"n" + "o", as in "north" without the r.',
    mnemonic: {
      story: 'A "no entry" sign: a circle with a slash through it.',
      emoji: '🚫',
      shape: 'One round stroke that starts in the middle and circles counter-clockwise. It is also a very common particle meaning "of".',
    },
    examples: [
      { kana: 'きのこ', romaji: 'kinoko', meaning: 'mushroom' },
      { kana: 'つの', romaji: 'tsuno', meaning: 'horn' },
    ],
    confusables: ['hira-me', 'hira-a'],
  }),

  // ── H row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'は',
    romaji: 'ha',
    row: 'h',
    pronunciation: '"h" + "a", as in "hard". Special rule: when used as the topic particle, は is read "wa" (Chapter 4).',
    mnemonic: {
      story: 'Someone leaning on a post, laughing "ha-ha" so hard they curl up into a loop.',
      emoji: '😂',
      shape: 'A vertical stroke, a crossbar, and a long vertical ending in a loop. ほ adds one more crossbar on top; け has no loop.',
    },
    examples: [
      { kana: 'はな', romaji: 'hana', meaning: 'flower; nose' },
      { kana: 'はし', romaji: 'hashi', meaning: 'chopsticks; bridge' },
    ],
    confusables: ['hira-ho', 'hira-ke'],
  }),
  basic({
    kana: 'ひ',
    romaji: 'hi',
    row: 'h',
    pronunciation: '"h" + "i", like "he". The h is breathy, close to the "h" in "huge".',
    mnemonic: {
      story: 'A big grinning mouth going "hee-hee!"',
      emoji: '😁',
      shape: 'One stroke: a small flick, a deep U-shaped dip, then up and a short flick down.',
    },
    examples: [
      { kana: 'ひと', romaji: 'hito', meaning: 'person' },
      { kana: 'ひふ', romaji: 'hifu', meaning: 'skin' },
    ],
    confusables: ['hira-tsu'],
  }),
  basic({
    kana: 'ふ',
    romaji: 'fu',
    row: 'h',
    pronunciation: 'A soft "f" made by blowing gently between your lips (not your teeth), then "u". It sits between "f" and "h"; it is written "fu" in Hepburn and typed "fu" or "hu".',
    mnemonic: {
      story: 'Mount Fuji with spray blowing off each side of its peak: "Fu!"',
      emoji: '🗻',
      shape: 'Four strokes: a small top stroke, a curved middle, and a small dash on each side.',
    },
    examples: [
      { kana: 'ふね', romaji: 'fune', meaning: 'boat' },
      { kana: 'さいふ', romaji: 'saifu', meaning: 'wallet' },
    ],
    confusables: ['hira-su'],
  }),
  basic({
    kana: 'へ',
    romaji: 'he',
    row: 'h',
    pronunciation: '"h" + "e", as in "hen". As the direction particle ("to, towards"), へ is read "e" (Chapter 4).',
    mnemonic: {
      story: 'A gentle hill: "Hey, let\'s climb that hill!"',
      emoji: '⛰️',
      shape: 'One stroke rising briefly, then sloping down to the right. It is the same in hiragana and katakana.',
    },
    examples: [
      { kana: 'へそ', romaji: 'heso', meaning: 'belly button' },
      { kana: 'へた', romaji: 'heta', meaning: 'unskilled, bad at' },
    ],
    confusables: ['hira-ku'],
  }),
  basic({
    kana: 'ほ',
    romaji: 'ho',
    row: 'h',
    pronunciation: '"h" + "o", as in "horse" without the r.',
    mnemonic: {
      story: 'Like は wearing a hat: "Ho ho ho!"',
      emoji: '🎅',
      shape: 'Like は with an extra crossbar on top (two crossbars, ending in a loop).',
    },
    examples: [
      { kana: 'ほし', romaji: 'hoshi', meaning: 'star' },
      { kana: 'ほね', romaji: 'hone', meaning: 'bone' },
    ],
    confusables: ['hira-ha', 'hira-ma'],
  }),

  // ── M row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'ま',
    romaji: 'ma',
    row: 'm',
    pronunciation: '"m" + "a", as in "mama".',
    mnemonic: {
      story: 'A ship\'s mast with two sails crossing it and a rope looped at the bottom.',
      emoji: '⛵',
      shape: 'Two crossbars and a vertical ending in a loop. ほ has an extra post on the left; よ has only one short bar.',
    },
    examples: [
      { kana: 'うま', romaji: 'uma', meaning: 'horse' },
      { kana: 'まち', romaji: 'machi', meaning: 'town' },
    ],
    confusables: ['hira-ho', 'hira-yo', 'hira-ha'],
  }),
  basic({
    kana: 'み',
    romaji: 'mi',
    row: 'm',
    pronunciation: '"m" + "i", like "me".',
    mnemonic: {
      story: 'A microphone cord coiled into a loop, with the mic sticking out: "Me! Me! Pick me!"',
      emoji: '🎤',
      shape: 'A stroke that zig-zags into a loop with a long tail, plus a short slanted stroke crossing the tail.',
    },
    examples: [
      { kana: 'みみ', romaji: 'mimi', meaning: 'ear' },
      { kana: 'うみ', romaji: 'umi', meaning: 'sea' },
    ],
    confusables: ['hira-yu'],
  }),
  basic({
    kana: 'む',
    romaji: 'mu',
    row: 'm',
    pronunciation: '"m" + "u", like "moo" but short.',
    mnemonic: {
      story: 'A cow saying "moo". The loop is its nose ring and the dot is a fly buzzing nearby.',
      emoji: '🐄',
      shape: 'A crossbar, a vertical that loops on the left and sweeps right, and a small dot on the right. す has no dot and loops in the middle.',
    },
    examples: [
      { kana: 'むし', romaji: 'mushi', meaning: 'insect, bug' },
      { kana: 'さむい', romaji: 'samui', meaning: 'cold (weather)' },
    ],
    confusables: ['hira-su'],
  }),
  basic({
    kana: 'め',
    romaji: 'me',
    row: 'm',
    pronunciation: '"m" + "e", as in "met".',
    mnemonic: {
      story: 'An eye with crossing eyelashes. Handy fact: め means "eye" in Japanese.',
      emoji: '👁️',
      shape: 'A short slanted stroke and a big curving stroke crossing it, with no loop. ぬ has a loop at the end.',
    },
    examples: [
      { kana: 'め', romaji: 'me', meaning: 'eye' },
      { kana: 'あめ', romaji: 'ame', meaning: 'rain' },
    ],
    confusables: ['hira-nu', 'hira-no', 'hira-a'],
  }),
  basic({
    kana: 'も',
    romaji: 'mo',
    row: 'm',
    pronunciation: '"m" + "o", as in "more" without the r.',
    mnemonic: {
      story: 'A fishing hook with two worms on it, so you can catch "more" fish.',
      emoji: '🪱',
      shape: 'A hook shape (like し) with two crossbars through it. し has no crossbars.',
    },
    examples: [
      { kana: 'もも', romaji: 'momo', meaning: 'peach' },
      { kana: 'くも', romaji: 'kumo', meaning: 'cloud; spider' },
    ],
    confusables: ['hira-shi'],
  }),

  // ── Y row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'や',
    romaji: 'ya',
    row: 'y',
    pronunciation: '"y" + "a", as in "yard". Only や, ゆ and よ exist in the Y row.',
    mnemonic: {
      story: 'A yak with its horns sticking out.',
      emoji: '🐂',
      shape: 'A curved stroke with a hook, a short dash, and a long slanted stroke crossing it. Small ゃ is used in combinations (Chapter 3).',
    },
    examples: [
      { kana: 'やま', romaji: 'yama', meaning: 'mountain' },
      { kana: 'へや', romaji: 'heya', meaning: 'room' },
    ],
    confusables: ['hira-ka', 'hira-se'],
  }),
  basic({
    kana: 'ゆ',
    romaji: 'yu',
    row: 'y',
    pronunciation: '"y" + "u", like "you" but short.',
    mnemonic: {
      story: 'ゆ means "hot water" and is printed on the curtains of Japanese hot springs: a hot bath with a towel hanging over it.',
      emoji: '♨️',
      shape: 'A vertical stroke that curves into a big loop, with a second long stroke through the middle.',
    },
    examples: [
      { kana: 'ゆき', romaji: 'yuki', meaning: 'snow' },
      { kana: 'ふゆ', romaji: 'fuyu', meaning: 'winter' },
    ],
    confusables: ['hira-mi'],
  }),
  basic({
    kana: 'よ',
    romaji: 'yo',
    row: 'y',
    pronunciation: '"y" + "o", as in "yawn" said quickly.',
    mnemonic: {
      story: 'A yo-yo hanging on its string from a hook.',
      emoji: '🪀',
      shape: 'A short horizontal on the right and a vertical ending in a loop. ま has two long crossbars.',
    },
    examples: [
      { kana: 'よこ', romaji: 'yoko', meaning: 'side' },
      { kana: 'よむ', romaji: 'yomu', meaning: 'to read' },
    ],
    confusables: ['hira-ma'],
  }),

  // ── R row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'ら',
    romaji: 'ra',
    row: 'r',
    pronunciation: 'The Japanese r is a light tap of the tongue behind the teeth, between English r, l and d. Try saying "la" with a quick flick.',
    mnemonic: {
      story: 'A rabbit sitting down, one ear sticking up.',
      emoji: '🐇',
      shape: 'A short slanted stroke, then a vertical that curves out into a round belly. う has a flat dash on top.',
    },
    examples: [
      { kana: 'そら', romaji: 'sora', meaning: 'sky' },
      { kana: 'さくら', romaji: 'sakura', meaning: 'cherry blossom' },
    ],
    confusables: ['hira-u', 'hira-chi'],
  }),
  basic({
    kana: 'り',
    romaji: 'ri',
    row: 'r',
    pronunciation: 'A light tapped r + "i": "ree" with a flick of the tongue.',
    mnemonic: {
      story: 'Two reeds swaying by the river; the right one grew taller.',
      emoji: '🌾',
      shape: 'A short left stroke with a hook and a long right stroke. い has the long stroke on the left.',
    },
    examples: [
      { kana: 'とり', romaji: 'tori', meaning: 'bird' },
      { kana: 'りす', romaji: 'risu', meaning: 'squirrel' },
    ],
    confusables: ['hira-i'],
  }),
  basic({
    kana: 'る',
    romaji: 'ru',
    row: 'r',
    pronunciation: 'A light tapped r + "u".',
    mnemonic: {
      story: 'A road that ends in a roundabout loop: "ru" for loop.',
      emoji: '🔁',
      shape: 'One stroke: zig-zag, a big curve, and a small loop at the end. ろ has no loop.',
    },
    examples: [
      { kana: 'さる', romaji: 'saru', meaning: 'monkey' },
      { kana: 'よる', romaji: 'yoru', meaning: 'night' },
    ],
    confusables: ['hira-ro'],
  }),
  basic({
    kana: 'れ',
    romaji: 're',
    row: 'r',
    pronunciation: 'A light tapped r + "e".',
    mnemonic: {
      story: 'A ray of sunlight hits a post and bounces off with a kick.',
      emoji: '☀️',
      shape: 'A vertical stroke, then a zig-zag ending in an outward kick. ね ends in a loop; わ in a round belly.',
    },
    examples: [
      { kana: 'これ', romaji: 'kore', meaning: 'this' },
      { kana: 'すみれ', romaji: 'sumire', meaning: 'violet (flower)' },
    ],
    confusables: ['hira-ne', 'hira-wa'],
  }),
  basic({
    kana: 'ろ',
    romaji: 'ro',
    row: 'r',
    pronunciation: 'A light tapped r + "o".',
    mnemonic: {
      story: 'A winding road that ends without a loop, unlike る.',
      emoji: '🛣️',
      shape: 'Exactly like る but without the loop at the end.',
    },
    examples: [
      { kana: 'いろ', romaji: 'iro', meaning: 'colour' },
      { kana: 'しろ', romaji: 'shiro', meaning: 'white; castle' },
    ],
    confusables: ['hira-ru', 'hira-so'],
  }),

  // ── W row and ん ────────────────────────────────────────────────────────
  basic({
    kana: 'わ',
    romaji: 'wa',
    row: 'w',
    pronunciation: '"w" + "a", as in "water", with relaxed lips.',
    mnemonic: {
      story: 'A duck waddling along with a round belly: "wa-wa".',
      emoji: '🦆',
      shape: 'A vertical stroke, then a zig-zag ending in a smooth round belly. ね loops; れ kicks out.',
    },
    examples: [
      { kana: 'かわ', romaji: 'kawa', meaning: 'river' },
      { kana: 'わたし', romaji: 'watashi', meaning: 'I, me' },
    ],
    confusables: ['hira-ne', 'hira-re'],
  }),
  basic({
    id: 'hira-wo',
    kana: 'を',
    romaji: 'o',
    row: 'w',
    pronunciation: 'Pronounced "o", exactly like お. It is used almost only as the object particle (marking what an action is done to). Often typed as "wo" on keyboards.',
    mnemonic: {
      story: 'A juggler wobbling under a heavy object they are carrying. を marks the object, and it sounds like "o".',
      emoji: '🤹',
      shape: 'A short crossbar, a zig-zag stroke, then a curve like a backwards c sitting on the line.',
    },
    examples: [
      { kana: 'ほんを よむ', romaji: 'hon o yomu', meaning: 'to read a book' },
      { kana: 'てを あらう', romaji: 'te o arau', meaning: 'to wash (your) hands' },
    ],
    confusables: ['hira-o'],
  }),
  basic({
    kana: 'ん',
    romaji: 'n',
    row: 'n-final',
    pronunciation: 'A nasal "n" that never starts a word. It shifts slightly with the next sound (closer to "m" before b, p or m, and "ng" before k or g), but it is always written "n". Before a vowel or y, Hepburn adds an apostrophe: きんえん = kin\'en.',
    mnemonic: {
      story: 'A lower-case "n" written in a hurry with a little tail.',
      emoji: '✍️',
      shape: 'One stroke: down to the left, up and over a small hump, ending with a tail. え has an extra dash on top.',
    },
    examples: [
      { kana: 'ほん', romaji: 'hon', meaning: 'book' },
      { kana: 'みかん', romaji: 'mikan', meaning: 'mandarin orange' },
    ],
    confusables: ['hira-e', 'hira-so'],
  }),
];
