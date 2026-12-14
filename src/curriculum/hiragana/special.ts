import type { RuleSection, WordItem } from '../../types/curriculum';

/**
 * Chapter 4: special pronunciation. Rules use modified Hepburn:
 * - small っ doubles the following consonant (っち → tch)
 * - long vowels: ā ū ē ō with macrons; long i is written "ii"; えい is written "ei"
 * - particles は/へ/を are written wa/e/o
 * - ん before a vowel or y is written n' (きんえん = kin'en)
 */

const practice = (
  id: string,
  kana: string,
  romaji: string,
  meaning: string,
  readingDistractors: string[],
  note?: string,
): WordItem => ({
  kind: 'word',
  moduleId: 'hiragana',
  id: `rule-${id}`,
  kana,
  romaji,
  meaning,
  category: 'rule-practice',
  readingDistractors,
  questionTypes: ['reading'],
  ...(note ? { note } : {}),
});

const symbol = (id: string, kana: string, romaji: string, meaning: string, note: string): WordItem => ({
  kind: 'word',
  moduleId: 'hiragana',
  id: `punct-${id}`,
  kana,
  romaji,
  meaning,
  category: 'rule-practice',
  note,
  questionTypes: ['word-to-meaning'],
  speech: '',
});

export const SOKUON_WORDS: readonly WordItem[] = [
  practice('kitte', 'きって', 'kitte', 'postage stamp', ['kite', 'kittsu', 'kiite']),
  practice('zasshi', 'ざっし', 'zasshi', 'magazine', ['zashi', 'zatsushi', 'zashii']),
  practice('matcha', 'まっちゃ', 'matcha', 'powdered green tea', ['macha', 'matsucha', 'machiya']),
  practice('ippai', 'いっぱい', 'ippai', 'full; a lot', ['ipai', 'itsupai', 'ippae']),
  practice('chotto', 'ちょっと', 'chotto', 'a little; just a moment', ['choto', 'chiyotto', 'chotsuto']),
  practice('otto', 'おっと', 'otto', 'husband', ['oto', 'otsuto', 'ottsu']),
];

export const LONG_VOWEL_WORDS: readonly WordItem[] = [
  practice('okaasan', 'おかあさん', 'okāsan', 'mother', ['okasan', 'okaisan', 'ōkasan']),
  practice('oniisan', 'おにいさん', 'oniisan', 'older brother', ['onisan', 'onēsan', 'oniiyasan']),
  practice('oneesan', 'おねえさん', 'onēsan', 'older sister', ['onesan', 'oniisan', 'onēsa']),
  practice('kuuki', 'くうき', 'kūki', 'air', ['kuki', 'kōki', 'kūke']),
  practice('sensei', 'せんせい', 'sensei', 'teacher', ['sense', 'sansei', 'senshi'],
    'えい is written "ei" in Hepburn but usually pronounced as a long e.'),
  practice('otousan', 'おとうさん', 'otōsan', 'father', ['otosan', 'otausan', 'ōtosan']),
  practice('ookii', 'おおきい', 'ōkii', 'big', ['okii', 'ōki', 'akii']),
  practice('obaasan', 'おばあさん', 'obāsan', 'grandmother', ['obasan', 'obēsan', 'ōbasan'],
    'Compare おばさん (obasan, aunt): vowel length changes the meaning.'),
];

export const PARTICLE_WORDS: readonly WordItem[] = [
  practice('watashiwa', 'わたしは', 'watashi wa', 'as for me… (topic)', ['watashi ha', 'watashi o', 'watashi e'],
    'は is read "wa" when it marks the topic.'),
  practice('gakkoue', 'がっこうへ いく', 'gakkō e iku', 'to go to school', ['gakkō he iku', 'gakko e iku', 'gakkō o iku'],
    'へ is read "e" when it marks a direction.'),
  practice('mizuo', 'みずを のむ', 'mizu o nomu', 'to drink water', ['mizu wa nomu', 'mizu e nomu', 'mizu mo nomu'],
    'を is read "o" and marks the object.'),
  practice('konnichiwa', 'こんにちは', 'konnichiwa', 'hello; good afternoon', ['konnichiha', 'konichiwa', 'konnichiwo'],
    'The final は is the old topic particle, so it is read "wa".'),
  practice('konbanwa', 'こんばんは', 'konbanwa', 'good evening', ['konbanha', 'konbanwo', 'kobanwa']),
];

export const PUNCTUATION_ITEMS: readonly WordItem[] = [
  symbol('maru', '。', 'maru', 'full stop (period)', 'Ends a sentence. Called まる (maru), "circle".'),
  symbol('ten', '、', 'ten', 'comma', 'Separates parts of a sentence. Called てん (ten), "dot".'),
  symbol('kagikakko', '「」', 'kagikakko', 'quotation marks', 'Used like "…" around speech and quotes.'),
  symbol('chouonpu', 'ー', 'chōonpu', 'long vowel mark', 'Lengthens the vowel before it. Mostly used with katakana (e.g. loanwords).'),
];

export const EXCEPTION_WORDS: readonly WordItem[] = [
  practice('desu', 'です', 'desu', 'is / am / are (polite)', ['dese', 'desa', 'dezu'],
    'The final u is usually whispered, so it often sounds like "dess".'),
  practice('suki', 'すき', 'suki', 'liked, fond of', ['suke', 'saki', 'sukii'],
    'The u is often whispered, so it can sound like "ski".'),
  practice('kinen', 'きんえん', "kin'en", 'no smoking', ['kinen', 'kinnen', "ki'nen"],
    "An apostrophe after n shows that ん is its own beat before a vowel: kin'en (きんえん) vs kinen (きねん)."),
  practice('honya', 'ほんや', "hon'ya", 'bookshop', ['honya', 'honyo', 'hoya'],
    "ん + や is written n'ya; ほにゃ would be honya."),
  practice('sanpo', 'さんぽ', 'sanpo', 'a walk', ['sampo', 'sanbo', 'sapo'],
    'ん sounds like m before p, b and m, but modified Hepburn still writes n.'),
];

export const SOKUON_RULES: readonly RuleSection[] = [
  {
    heading: 'The small っ is a pause, not "tsu"',
    body: 'A small っ (sokuon) is not pronounced on its own. It holds the next consonant for one extra beat, a tiny stop before you say it. In romaji, double the next consonant.',
    examples: [
      { kana: 'きって', romaji: 'kitte', meaning: 'postage stamp' },
      { kana: 'ざっし', romaji: 'zasshi', meaning: 'magazine' },
    ],
  },
  {
    heading: 'Size changes meaning',
    body: 'Compare full-size and small versions: one beat less, a different word. Listen for the little stop.',
    examples: [
      { kana: 'きて', romaji: 'kite', meaning: 'come! (please come)' },
      { kana: 'きって', romaji: 'kitte', meaning: 'postage stamp' },
      { kana: 'おと', romaji: 'oto', meaning: 'sound' },
      { kana: 'おっと', romaji: 'otto', meaning: 'husband' },
    ],
  },
  {
    heading: 'Before ch, write t',
    body: 'When っ comes before ち/ちゃ/ちゅ/ちょ, modified Hepburn writes "tch", not "cch".',
    examples: [{ kana: 'まっちゃ', romaji: 'matcha', meaning: 'powdered green tea' }],
  },
];

export const LONG_VOWEL_RULES: readonly RuleSection[] = [
  {
    heading: 'Long vowels last two beats',
    body: 'Adding a vowel after another stretches the sound to twice its length. Hepburn marks long a, u, e and o with a macron (ā ū ē ō). Long i is simply written "ii".',
    examples: [
      { kana: 'おかあさん', romaji: 'okāsan', meaning: 'mother' },
      { kana: 'おにいさん', romaji: 'oniisan', meaning: 'older brother' },
      { kana: 'くうき', romaji: 'kūki', meaning: 'air' },
      { kana: 'おねえさん', romaji: 'onēsan', meaning: 'older sister' },
    ],
  },
  {
    heading: 'おう and えい',
    body: 'Long o is usually spelled おう, and sometimes おお. Long e is usually spelled えい. Both are written as they sound in romaji: おう → ō, but えい stays "ei".',
    examples: [
      { kana: 'おとうさん', romaji: 'otōsan', meaning: 'father' },
      { kana: 'おおきい', romaji: 'ōkii', meaning: 'big' },
      { kana: 'せんせい', romaji: 'sensei', meaning: 'teacher' },
    ],
  },
  {
    heading: 'Length changes meaning',
    body: 'Hold long vowels for their full length: a short vowel can make a different word.',
    examples: [
      { kana: 'おばさん', romaji: 'obasan', meaning: 'aunt' },
      { kana: 'おばあさん', romaji: 'obāsan', meaning: 'grandmother' },
      { kana: 'ゆき', romaji: 'yuki', meaning: 'snow' },
      { kana: 'ゆうき', romaji: 'yūki', meaning: 'courage' },
    ],
  },
];

export const PARTICLE_RULES: readonly RuleSection[] = [
  {
    heading: 'Three particles read differently',
    body: 'Particles are small grammar words. Three of them keep an old spelling: は (topic) is read "wa", へ (direction) is read "e", and を (object) is read "o". Everywhere else, は, へ and を follow their normal sounds.',
    examples: [
      { kana: 'わたしは', romaji: 'watashi wa', meaning: 'as for me… (topic)' },
      { kana: 'がっこうへ いく', romaji: 'gakkō e iku', meaning: 'to go to school' },
      { kana: 'みずを のむ', romaji: 'mizu o nomu', meaning: 'to drink water' },
    ],
  },
  {
    heading: 'Greetings that end in は',
    body: 'こんにちは and こんばんは end with the topic particle は, so the end is read "wa".',
    examples: [
      { kana: 'こんにちは', romaji: 'konnichiwa', meaning: 'hello' },
      { kana: 'こんばんは', romaji: 'konbanwa', meaning: 'good evening' },
    ],
  },
  {
    heading: 'Japanese punctuation',
    body: 'A sentence ends with 。 (maru) and uses 、 (ten) as a comma. 「 」 work like quotation marks. Normal Japanese text has no spaces between words; beginner books, and this app, add spaces to help you read.',
    examples: [{ kana: '「こんにちは。」', romaji: '"konnichiwa."', meaning: '"Hello."' }],
  },
];

export const EXCEPTION_RULES: readonly RuleSection[] = [
  {
    heading: 'Whispered vowels',
    body: 'In standard Tokyo speech, i and u between voiceless consonants, or at the end of です and ます, are often whispered. It is spelled normally; it just sounds lighter.',
    examples: [
      { kana: 'です', romaji: 'desu', meaning: 'is / am / are (polite)' },
      { kana: 'すき', romaji: 'suki', meaning: 'liked, fond of' },
    ],
  },
  {
    heading: 'ん is its own beat',
    body: "ん always takes a full beat. When a vowel or y follows it, Hepburn adds an apostrophe so you don't merge the sounds.",
    examples: [
      { kana: 'きんえん', romaji: "kin'en", meaning: 'no smoking' },
      { kana: 'きねん', romaji: 'kinen', meaning: 'commemoration' },
      { kana: 'ほんや', romaji: "hon'ya", meaning: 'bookshop' },
    ],
  },
  {
    heading: 'ん changes colour',
    body: 'ん sounds like "m" before p, b and m, and like "ng" before k and g. Modified Hepburn still writes it as n.',
    examples: [
      { kana: 'さんぽ', romaji: 'sanpo', meaning: 'a walk' },
      { kana: 'りんご', romaji: 'ringo', meaning: 'apple' },
    ],
  },
];
