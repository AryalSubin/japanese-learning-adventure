import type { ExampleSentence, KanjiComponent, KanjiOrigin, KanjiReading } from '../../types/curriculum';

/**
 * Hand-checked data for the first 50 kanji (roughly JLPT N5 level).
 *
 * - Readings list the forms a beginner meets first, not every dictionary reading.
 * - `origin` is given only where the historical explanation is well established;
 *   everything in `mnemonic` is an invented memory aid and is shown as such.
 * - Stroke counts and stroke order come from KanjiVG (see strokeData.generated.ts).
 */
export interface KanjiSource {
  char: string;
  meaning: string;
  on: readonly (string | KanjiReading)[];
  kun: readonly (string | KanjiReading)[];
  components: readonly KanjiComponent[];
  mnemonic: string;
  origin?: KanjiOrigin;
  readingNote?: string;
  examples: readonly [string, string][];
  lookalikes?: readonly string[];
}

export const r = (kana: string, okurigana?: string, note?: string): KanjiReading => ({
  kana,
  ...(okurigana ? { okurigana } : {}),
  ...(note ? { note } : {}),
});

const picture = (note: string): KanjiOrigin => ({ type: 'pictograph', note });
const indicator = (note: string): KanjiOrigin => ({ type: 'indicator', note });
const compound = (note: string): KanjiOrigin => ({ type: 'compound', note });
const phono = (note: string): KanjiOrigin => ({ type: 'phono-semantic', note });

export const KANJI_PACKS: readonly { id: string; title: string; summary: string; kanji: readonly KanjiSource[] }[] = [
  {
    id: 'kj-p1',
    title: 'Sun, moon & land',
    summary: 'Five pictures you can still see: 日 月 人 山 川',
    kanji: [
      {
        char: '日', meaning: 'sun; day', on: ['ニチ', 'ニ'], kun: ['ひ', r('か', undefined, 'for dates: 三日 (みっか)')],
        components: [{ element: '日', meaning: 'the sun itself — a box with a line through the middle' }],
        mnemonic: 'A window with the bright sun shining through the middle bar.',
        origin: picture('A drawing of the sun: originally a circle with a dot, squared off over time.'),
        readingNote: 'ひ on its own (sun, day), にち in 毎日 (まいにち) and 日曜日 (にちようび), に in 日本 (にほん). 今日 (きょう) is a special reading of the whole word.',
        examples: [['今日|きょう は いい 天気|てんき です 。', 'The weather is nice today.'], ['日本|にほん に 行きたい|いきたい です 。', 'I want to go to Japan.']],
        lookalikes: ['目', '白'],
      },
      {
        char: '月', meaning: 'moon; month', on: ['ゲツ', 'ガツ'], kun: ['つき'],
        components: [{ element: '月', meaning: 'the moon — also used for “body/flesh” inside other kanji' }],
        mnemonic: 'A crescent moon standing upright, with two lines of moonlight inside.',
        origin: picture('A drawing of a crescent moon.'),
        readingNote: 'つき for the moon itself, げつ in 月曜日 (げつようび, Monday), がつ for month names: 一月 (いちがつ, January).',
        examples: [['月|つき が きれい です ね 。', 'The moon is beautiful, isn’t it?'], ['月曜日|げつようび は 忙しい|いそがしい です 。', 'Mondays are busy.']],
      },
      {
        char: '人', meaning: 'person', on: ['ジン', 'ニン'], kun: ['ひと'],
        components: [{ element: '人', meaning: 'a person walking, seen from the side' }],
        mnemonic: 'Two legs striding forward — a person on the move.',
        origin: picture('A drawing of a person seen from the side.'),
        readingNote: 'ひと on its own. じん after a country: 日本人 (にほんじん). 一人 (ひとり) and 二人 (ふたり) are special readings to learn as words.',
        examples: [['あの 人|ひと は 先生|せんせい です 。', 'That person is a teacher.'], ['私|わたし は 日本人|にほんじん じゃないです 。', 'I am not Japanese.']],
        lookalikes: ['入', '大'],
      },
      {
        char: '山', meaning: 'mountain', on: ['サン'], kun: ['やま'],
        components: [{ element: '山', meaning: 'three peaks, the middle one tallest' }],
        mnemonic: 'Three peaks in a row: the middle mountain is the tallest.',
        origin: picture('A drawing of a mountain range with three peaks.'),
        readingNote: 'やま on its own; さん in mountain names: 富士山 (ふじさん).',
        examples: [['山|やま に 登ります|のぼります 。', 'I’ll climb the mountain.'], ['富士山|ふじさん は 高い|たかい です 。', 'Mount Fuji is tall.']],
      },
      {
        char: '川', meaning: 'river', on: ['セン'], kun: ['かわ'],
        components: [{ element: '川', meaning: 'three lines of flowing water' }],
        mnemonic: 'Three streams of water running side by side down a riverbed.',
        origin: picture('A drawing of flowing water between two banks.'),
        readingNote: 'かわ on its own; it often becomes がわ after another word, e.g. 小川 (おがわ, stream).',
        examples: [['川|かわ で 魚|さかな を 見ました|みました 。', 'I saw fish in the river.']],
        lookalikes: ['三', '州'],
      },
    ],
  },
  {
    id: 'kj-p2',
    title: 'Five elements',
    summary: 'Fire, water, tree, gold, earth: 火 水 木 金 土 — and the days of the week',
    kanji: [
      {
        char: '火', meaning: 'fire', on: ['カ'], kun: ['ひ'],
        components: [{ element: '火', meaning: 'a flame with sparks flying out' }],
        mnemonic: 'A campfire: two sparks jump up on each side of the flame.',
        origin: picture('A drawing of flames.'),
        readingNote: 'ひ on its own; か in 火曜日 (かようび, Tuesday).',
        examples: [['火曜日|かようび に 会いましょう|あいましょう 。', 'Let’s meet on Tuesday.'], ['火|ひ が 熱い|あつい です 。', 'The fire is hot.']],
      },
      {
        char: '水', meaning: 'water', on: ['スイ'], kun: ['みず'],
        components: [{ element: '水', meaning: 'a main stream with splashes on both sides' }],
        mnemonic: 'A waterfall in the middle with water splashing to the left and right.',
        origin: picture('A drawing of flowing water.'),
        readingNote: 'みず on its own; すい in 水曜日 (すいようび, Wednesday).',
        examples: [['水|みず を ください 。', 'Water, please.'], ['水曜日|すいようび は 休み|やすみ です 。', 'Wednesday is my day off.']],
        lookalikes: ['氷', '木'],
      },
      {
        char: '木', meaning: 'tree; wood', on: ['モク', 'ボク'], kun: ['き'],
        components: [{ element: '木', meaning: 'a tree: trunk, branches and roots' }],
        mnemonic: 'A tree: a trunk going up, branches across, roots spreading down.',
        origin: picture('A drawing of a tree with branches and roots.'),
        readingNote: 'き on its own; もく in 木曜日 (もくようび, Thursday).',
        examples: [['大きい|おおきい 木|き が あります 。', 'There is a big tree.'], ['木曜日|もくようび に テスト が あります 。', 'There’s a test on Thursday.']],
        lookalikes: ['本', '休', '林'],
      },
      {
        char: '金', meaning: 'gold; money', on: ['キン', 'コン'], kun: ['かね'],
        components: [
          { element: '人', meaning: 'a roof shape on top' },
          { element: '王', meaning: 'layers inside (looks like “king”)' },
          { element: '丷', meaning: 'two nuggets' },
        ],
        mnemonic: 'Under a roof, a king guards two nuggets of gold.',
        readingNote: 'かね / お金 (おかね) for money; きん in 金曜日 (きんようび, Friday) and for gold.',
        examples: [['お金|おかね が ありません 。', 'I have no money.'], ['金曜日|きんようび は 楽しい|たのしい です 。', 'Fridays are fun.']],
      },
      {
        char: '土', meaning: 'soil; earth', on: ['ド', 'ト'], kun: ['つち'],
        components: [{ element: '土', meaning: 'a sprout or mound on flat ground' }],
        mnemonic: 'A small cross of a plant poking up out of the flat ground.',
        readingNote: 'つち on its own; ど in 土曜日 (どようび, Saturday). Note the longer bottom line: 士 (samurai) has a shorter one.',
        examples: [['土曜日|どようび に 買い物|かいもの を します 。', 'I go shopping on Saturday.']],
        lookalikes: ['士', '上', '工'],
      },
    ],
  },
  {
    id: 'kj-p3',
    title: 'Numbers 1–5',
    summary: 'Counting kanji: 一 二 三 四 五',
    kanji: [
      {
        char: '一', meaning: 'one', on: ['イチ', 'イッ'], kun: [r('ひと', 'つ')],
        components: [{ element: '一', meaning: 'one line' }],
        mnemonic: 'One finger held flat: one line.',
        origin: indicator('A single counting stroke.'),
        readingNote: 'いち when counting; ひとつ for “one thing”; 一人 (ひとり) is one person.',
        examples: [['りんご を 一つ|ひとつ ください 。', 'One apple, please.'], ['一人|ひとり で 行きます|いきます 。', 'I’ll go alone.']],
      },
      {
        char: '二', meaning: 'two', on: ['ニ'], kun: [r('ふた', 'つ')],
        components: [{ element: '二', meaning: 'two lines; the bottom one is longer' }],
        mnemonic: 'Two lines: a short one resting on a long one.',
        origin: indicator('Two counting strokes.'),
        readingNote: 'に when counting; ふたつ for “two things”; 二人 (ふたり) is two people.',
        examples: [['コーヒー を 二つ|ふたつ ください 。', 'Two coffees, please.']],
      },
      {
        char: '三', meaning: 'three', on: ['サン'], kun: [r('みっ', 'つ'), 'み'],
        components: [{ element: '三', meaning: 'three lines; the middle one is shortest' }],
        mnemonic: 'Three lines, like three stacked chopsticks.',
        origin: indicator('Three counting strokes.'),
        readingNote: 'さん when counting; みっつ for “three things”.',
        examples: [['猫|ねこ が 三|さん びき います 。', 'There are three cats.']],
        lookalikes: ['川'],
      },
      {
        char: '四', meaning: 'four', on: ['シ'], kun: ['よん', 'よ', r('よっ', 'つ')],
        components: [
          { element: '囗', meaning: 'an enclosure (a box)' },
          { element: '儿', meaning: 'two legs inside' },
        ],
        mnemonic: 'A box with four corners and someone’s two legs inside: four.',
        readingNote: 'Usually よん, because し sounds like the word for death. よ in 四時 (よじ, four o’clock), し in 四月 (しがつ, April).',
        examples: [['四時|よじ に 帰ります|かえります 。', 'I’ll go home at four.']],
      },
      {
        char: '五', meaning: 'five', on: ['ゴ'], kun: [r('いつ', 'つ')],
        components: [{ element: '五', meaning: 'a lid, a zigzag and a base' }],
        mnemonic: 'A lid on top, a floor below, and a zigzag “5” squeezed in between.',
        examples: [['五分|ごふん 待って|まって ください 。', 'Please wait five minutes.']],
      },
    ],
  },
  {
    id: 'kj-p4',
    title: 'Numbers 6–10',
    summary: 'Counting kanji: 六 七 八 九 十',
    kanji: [
      {
        char: '六', meaning: 'six', on: ['ロク', 'ロッ'], kun: [r('むっ', 'つ')],
        components: [
          { element: '亠', meaning: 'a lid' },
          { element: '八', meaning: 'two legs spreading out' },
        ],
        mnemonic: 'A little hat on a figure with spread legs: six.',
        readingNote: 'ろく when counting; it becomes ろっ before some counters: 六本 (ろっぽん).',
        examples: [['六時|ろくじ に 起きます|おきます 。', 'I get up at six.']],
      },
      {
        char: '七', meaning: 'seven', on: ['シチ'], kun: ['なな', r('なな', 'つ')],
        components: [{ element: '七', meaning: 'a cross with a hooked tail' }],
        mnemonic: 'An upside-down 7 with a hook — flip it and you see the number.',
        readingNote: 'なな is the safer reading when counting (しち sounds like いち). But 七時 is しちじ.',
        examples: [['七時|しちじ に 晩ご飯|ばんごはん を 食べます|たべます 。', 'I eat dinner at seven.']],
      },
      {
        char: '八', meaning: 'eight', on: ['ハチ', 'ハッ'], kun: [r('やっ', 'つ')],
        components: [{ element: '八', meaning: 'two strokes spreading apart' }],
        mnemonic: 'Two lines opening outward, like the bottom of a figure 8.',
        readingNote: 'はち when counting; often はっ before a counter: 八百 (はっぴゃく).',
        examples: [['八時|はちじ に 学校|がっこう へ 行きます|いきます 。', 'I go to school at eight.']],
        lookalikes: ['人', '入'],
      },
      {
        char: '九', meaning: 'nine', on: ['キュウ', 'ク'], kun: [r('ここの', 'つ')],
        components: [{ element: '九', meaning: 'a bent arm with a hook' }],
        mnemonic: 'A strong arm bending at the elbow, nearly a full ten.',
        readingNote: 'きゅう when counting; く in 九時 (くじ, nine o’clock).',
        examples: [['九時|くじ に 寝ます|ねます 。', 'I go to bed at nine.']],
        lookalikes: ['丸', '力'],
      },
      {
        char: '十', meaning: 'ten', on: ['ジュウ', 'ジッ'], kun: ['とお'],
        components: [{ element: '十', meaning: 'a cross' }],
        mnemonic: 'A plus sign: all ten fingers crossed together.',
        readingNote: 'じゅう when counting. 十分 (じゅっぷん / じっぷん) is ten minutes.',
        examples: [['十時|じゅうじ に 会いましょう|あいましょう 。', 'Let’s meet at ten.']],
        lookalikes: ['千', '土'],
      },
    ],
  },
  {
    id: 'kj-p5',
    title: 'Size & position',
    summary: 'Big, small, inside, up, down: 大 小 中 上 下',
    kanji: [
      {
        char: '大', meaning: 'big', on: ['ダイ', 'タイ'], kun: [r('おお', 'きい')],
        components: [{ element: '大', meaning: 'a person with arms stretched wide' }],
        mnemonic: 'A person stretching their arms out wide: “It was THIS big!”',
        origin: picture('A drawing of a person standing with arms and legs spread.'),
        readingNote: 'おおきい as an adjective (大きい); だい in words like 大学 (だいがく) and 大好き (だいすき).',
        examples: [['大きい|おおきい 犬|いぬ です ね 。', 'What a big dog.'], ['猫|ねこ が 大好き|だいすき です 。', 'I love cats.']],
        lookalikes: ['犬', '太', '人'],
      },
      {
        char: '小', meaning: 'small', on: ['ショウ'], kun: [r('ちい', 'さい'), 'こ'],
        components: [{ element: '小', meaning: 'a hook with two little dots' }],
        mnemonic: 'One thin line with two tiny crumbs falling beside it: small.',
        readingNote: 'ちいさい as an adjective (小さい); しょう in 小学校 (しょうがっこう, elementary school).',
        examples: [['小さい|ちいさい 猫|ねこ が います 。', 'There is a small cat.']],
        lookalikes: ['少'],
      },
      {
        char: '中', meaning: 'middle; inside', on: ['チュウ'], kun: ['なか'],
        components: [{ element: '中', meaning: 'a box with a line straight through the middle' }],
        mnemonic: 'An arrow shot right through the centre of a target.',
        readingNote: 'なか on its own; ちゅう in 中国 (ちゅうごく, China) and 中学校.',
        examples: [['箱|はこ の 中|なか に 猫|ねこ が います 。', 'There is a cat in the box.']],
      },
      {
        char: '上', meaning: 'up; above', on: ['ジョウ'], kun: ['うえ', r('あ', 'がる')],
        components: [{ element: '上', meaning: 'a mark pointing up from a line' }],
        mnemonic: 'A flag pole standing up above the ground line.',
        origin: indicator('A mark above a horizontal line, meaning “above”.'),
        readingNote: 'うえ for “on top / above”; じょう in 上手 (じょうず, good at).',
        examples: [['机|つくえ の 上|うえ に 本|ほん が あります 。', 'There is a book on the desk.']],
        lookalikes: ['下', '土', '止'],
      },
      {
        char: '下', meaning: 'down; below', on: ['カ', 'ゲ'], kun: ['した', r('さ', 'がる')],
        components: [{ element: '下', meaning: 'a mark hanging below a line' }],
        mnemonic: 'A ceiling line with a lamp hanging down below it.',
        origin: indicator('A mark below a horizontal line, meaning “below”.'),
        readingNote: 'した for “under / below”; か in 地下鉄 (ちかてつ, subway); へ in 下手 (へた, bad at) is a special reading.',
        examples: [['机|つくえ の 下|した に かばん が あります 。', 'There is a bag under the desk.']],
        lookalikes: ['上', '卜'],
      },
    ],
  },
  {
    id: 'kj-p6',
    title: 'School life',
    summary: 'Book, study, school, life, ahead: 本 学 校 生 先',
    kanji: [
      {
        char: '本', meaning: 'book; origin', on: ['ホン'], kun: ['もと'],
        components: [
          { element: '木', meaning: 'tree' },
          { element: '一', meaning: 'a mark at the root' },
        ],
        mnemonic: 'A tree with a line marking its root — the origin. Books are made from trees.',
        origin: indicator('A tree (木) with a mark at its base, pointing to the root or origin.'),
        readingNote: 'ほん for book; ほん also in 日本 (にほん, Japan: “origin of the sun”). As a counter for long things it becomes ぽん or ぼん: 一本 (いっぽん), 三本 (さんぼん).',
        examples: [['この 本|ほん は おもしろい です 。', 'This book is interesting.']],
        lookalikes: ['木', '体', '末'],
      },
      {
        char: '学', meaning: 'study; learning', on: ['ガク', 'ガッ'], kun: [r('まな', 'ぶ')],
        components: [
          { element: '⺍', meaning: 'three little marks (like sparks of ideas)' },
          { element: '冖', meaning: 'a cover / roof' },
          { element: '子', meaning: 'child' },
        ],
        mnemonic: 'A child under a roof with ideas sparking above their head: studying.',
        readingNote: 'がく in 学生 (がくせい); it shortens to がっ before こ: 学校 (がっこう).',
        examples: [['私|わたし は 学生|がくせい です 。', 'I am a student.']],
        lookalikes: ['字'],
      },
      {
        char: '校', meaning: 'school', on: ['コウ'], kun: [],
        components: [
          { element: '木', meaning: 'tree / wood (meaning part)' },
          { element: '交', meaning: 'mix, exchange (sound part: こう)' },
        ],
        mnemonic: 'A wooden building where people mix and exchange ideas: a school.',
        origin: phono('木 (wood) gives the meaning, 交 (こう) gives the sound.'),
        readingNote: 'Almost always こう, as in 学校 (がっこう).',
        examples: [['学校|がっこう は 九時|くじ から です 。', 'School starts at nine.']],
      },
      {
        char: '生', meaning: 'life; birth; raw', on: ['セイ', 'ショウ'], kun: [r('い', 'きる'), r('う', 'まれる'), 'なま'],
        components: [{ element: '生', meaning: 'a sprout growing out of the ground' }],
        mnemonic: 'A plant pushing up out of the soil (土) with a new leaf: life.',
        origin: picture('A plant sprouting from the ground.'),
        readingNote: 'This kanji has many readings. Learn it in words: 学生 (がくせい), 先生 (せんせい), 生まれる (うまれる, to be born).',
        examples: [['田中|たなか さん は 先生|せんせい です 。', 'Ms. Tanaka is a teacher.']],
        lookalikes: ['主', '王'],
      },
      {
        char: '先', meaning: 'ahead; previous', on: ['セン'], kun: ['さき'],
        components: [
          { element: '⺧', meaning: 'a sprout or footprint (top)' },
          { element: '儿', meaning: 'legs walking' },
        ],
        mnemonic: 'Legs walking out in front of everyone — the one who goes ahead.',
        readingNote: 'せん in 先生 (せんせい, “born ahead” → teacher) and 先週 (せんしゅう, last week); さき for “ahead / first”.',
        examples: [['先生|せんせい 、 おはよう ございます 。', 'Good morning, teacher.']],
      },
    ],
  },
  {
    id: 'kj-p7',
    title: 'Animals',
    summary: 'Dog, cat, bird, fish, horse: 犬 猫 鳥 魚 馬',
    kanji: [
      {
        char: '犬', meaning: 'dog', on: ['ケン'], kun: ['いぬ'],
        components: [
          { element: '大', meaning: 'big' },
          { element: '丶', meaning: 'a dot (the dog’s ear)' },
        ],
        mnemonic: 'A big (大) animal with one floppy ear (the dot): a dog.',
        origin: picture('Originally a drawing of a dog; the modern shape looks like 大 plus a dot.'),
        readingNote: 'いぬ on its own and in 子犬 (こいぬ, puppy). The on’yomi けん appears in rarer words like 番犬 (ばんけん, guard dog).',
        examples: [['犬|いぬ が 好き|すき です 。', 'I like dogs.']],
        lookalikes: ['大', '太'],
      },
      {
        char: '猫', meaning: 'cat', on: ['ビョウ'], kun: ['ねこ'],
        components: [
          { element: '犭', meaning: 'animal (a dog-like beast)' },
          { element: '苗', meaning: 'seedling (sound part: びょう)' },
        ],
        mnemonic: 'An animal (犭) lazing in the seedlings (苗) of the garden: a cat.',
        origin: phono('犭 (animal) gives the meaning, 苗 (びょう) gives the sound.'),
        readingNote: 'Almost always ねこ.',
        examples: [['猫|ねこ は かわいい です 。', 'Cats are cute.']],
      },
      {
        char: '鳥', meaning: 'bird', on: ['チョウ'], kun: ['とり'],
        components: [
          { element: '鳥', meaning: 'a bird: head, eye, body' },
          { element: '灬', meaning: 'four dots: the bird’s feet and tail' },
        ],
        mnemonic: 'A bird with a beady eye on top and little feet (four dots) at the bottom.',
        origin: picture('A drawing of a bird with its feathers and feet.'),
        readingNote: 'とり on its own; it also means chicken in cooking: 焼き鳥 (やきとり).',
        examples: [['鳥|とり が 鳴いて|ないて います 。', 'A bird is singing.']],
        lookalikes: ['島', '馬', '烏'],
      },
      {
        char: '魚', meaning: 'fish', on: ['ギョ'], kun: ['さかな', 'うお'],
        components: [
          { element: '⺈', meaning: 'the head' },
          { element: '田', meaning: 'the scaly body' },
          { element: '灬', meaning: 'the tail fins' },
        ],
        mnemonic: 'A fish standing on its tail: pointy head, scaly body, flicking tail fins.',
        origin: picture('A drawing of a fish.'),
        readingNote: 'さかな is the everyday word.',
        examples: [['魚|さかな を 食べます|たべます か 。', 'Do you eat fish?']],
      },
      {
        char: '馬', meaning: 'horse', on: ['バ'], kun: ['うま'],
        components: [
          { element: '馬', meaning: 'the horse’s head and mane' },
          { element: '灬', meaning: 'four galloping legs' },
        ],
        mnemonic: 'A horse with a flowing mane on top and four legs galloping underneath.',
        origin: picture('A drawing of a horse with its mane and legs.'),
        readingNote: 'うま on its own.',
        examples: [['馬|うま に 乗りたい|のりたい です 。', 'I want to ride a horse.']],
        lookalikes: ['鳥'],
      },
    ],
  },
  {
    id: 'kj-p8',
    title: 'Time',
    summary: 'Hour, minute, year, now, what: 時 分 年 今 何',
    kanji: [
      {
        char: '時', meaning: 'time; o’clock', on: ['ジ'], kun: ['とき'],
        components: [
          { element: '日', meaning: 'sun (meaning part)' },
          { element: '寺', meaning: 'temple (sound part: じ)' },
        ],
        mnemonic: 'The sun (日) moving over the temple (寺) bell, which rings every hour.',
        origin: phono('日 (sun) gives the meaning, 寺 (じ) gives the sound.'),
        readingNote: 'じ after a number: 三時 (さんじ, three o’clock); 時間 (じかん) is time or hours; とき for “when”.',
        examples: [['今|いま 何時|なんじ です か 。', 'What time is it now?']],
      },
      {
        char: '分', meaning: 'minute; part; understand', on: ['フン', 'ブン'], kun: [r('わ', 'かる'), r('わ', 'ける')],
        components: [
          { element: '八', meaning: 'divide (two parts pulled apart)' },
          { element: '刀', meaning: 'knife / sword' },
        ],
        mnemonic: 'A knife (刀) cutting something into two parts (八): to divide — and a divided hour is a minute.',
        origin: compound('八 (split apart) over 刀 (knife): to cut apart.'),
        readingNote: 'ふん / ぷん for minutes: 五分 (ごふん), 一分 (いっぷん), 三分 (さんぷん). わかる (分かる) means to understand.',
        examples: [['五分|ごふん 待って|まって ください 。', 'Please wait five minutes.'], ['日本語|にほんご が 分かります|わかります か 。', 'Do you understand Japanese?']],
      },
      {
        char: '年', meaning: 'year; age', on: ['ネン'], kun: ['とし'],
        components: [{ element: '年', meaning: 'a person carrying the harvest (one harvest a year)' }],
        mnemonic: 'Someone carrying a heavy sheaf of rice home — once every year.',
        readingNote: 'ねん for years: 来年 (らいねん, next year), 二〇二六年. 今年 (ことし, this year) is a special reading.',
        examples: [['来年|らいねん 日本|にほん に 行きます|いきます 。', 'I’ll go to Japan next year.']],
        lookalikes: ['午', '牛'],
      },
      {
        char: '今', meaning: 'now', on: ['コン'], kun: ['いま'],
        components: [
          { element: '人', meaning: 'a roof (shaped like 人)' },
          { element: '一', meaning: 'one' },
          { element: 'フ', meaning: 'a hook (like katakana フ)' },
        ],
        mnemonic: 'Under a roof, one hook hangs the clock: now!',
        readingNote: 'いま on its own. Special whole-word readings: 今日 (きょう, today), 今朝 (けさ, this morning), 今年 (ことし, this year).',
        examples: [['今|いま 、 忙しい|いそがしい です か 。', 'Are you busy now?']],
        lookalikes: ['令', '会'],
      },
      {
        char: '何', meaning: 'what', on: ['カ'], kun: ['なに', 'なん'],
        components: [
          { element: '亻', meaning: 'person' },
          { element: '可', meaning: 'possible (sound part)' },
        ],
        mnemonic: 'A person (亻) standing next to a big question: “What is possible?”',
        origin: phono('亻 (person) with 可 giving the sound.'),
        readingNote: 'なん before で, の, ど and counters (何ですか, 何時); なに elsewhere (何を, 何が).',
        examples: [['これ は 何|なん です か 。', 'What is this?'], ['何|なに を 食べます|たべます か 。', 'What will you eat?']],
      },
    ],
  },
  {
    id: 'kj-p9',
    title: 'People & face',
    summary: 'I, friend, name, mouth, eye: 私 友 名 口 目',
    kanji: [
      {
        char: '私', meaning: 'I; private', on: ['シ'], kun: ['わたし'],
        components: [
          { element: '禾', meaning: 'grain plant' },
          { element: '厶', meaning: 'private, “mine”' },
        ],
        mnemonic: 'My (厶) own private rice plant (禾): this is mine — I.',
        readingNote: 'わたし is the everyday polite “I”.',
        examples: [['私|わたし は ミカ です 。', 'I’m Mika.']],
      },
      {
        char: '友', meaning: 'friend', on: ['ユウ'], kun: ['とも'],
        components: [
          { element: 'ナ', meaning: 'a hand' },
          { element: '又', meaning: 'another hand' },
        ],
        mnemonic: 'Two hands reaching out to each other: friends.',
        origin: compound('Two right hands together: people helping each other.'),
        readingNote: 'とも in 友達 (ともだち, friend).',
        examples: [['友達|ともだち と 映画|えいが を 見ます|みます 。', 'I watch a movie with a friend.']],
        lookalikes: ['反', '左'],
      },
      {
        char: '名', meaning: 'name', on: ['メイ', 'ミョウ'], kun: ['な'],
        components: [
          { element: '夕', meaning: 'evening' },
          { element: '口', meaning: 'mouth' },
        ],
        mnemonic: 'In the dark evening (夕) you can’t see faces, so you use your mouth (口) to call out names.',
        readingNote: 'な in 名前 (なまえ, name); めい in 名刺 (めいし, business card).',
        examples: [['お 名前|なまえ は 何|なん です か 。', 'What is your name?']],
        lookalikes: ['各', '多'],
      },
      {
        char: '口', meaning: 'mouth; opening', on: ['コウ', 'ク'], kun: ['くち'],
        components: [{ element: '口', meaning: 'an open mouth (a square)' }],
        mnemonic: 'A wide open mouth: “Ahh!”',
        origin: picture('A drawing of an open mouth.'),
        readingNote: 'くち on its own; it becomes ぐち in 出口 (でぐち, exit) and 入口 (いりぐち, entrance).',
        examples: [['出口|でぐち は どこ です か 。', 'Where is the exit?']],
        lookalikes: ['ロ', '日', '囗'],
      },
      {
        char: '目', meaning: 'eye', on: ['モク'], kun: ['め'],
        components: [{ element: '目', meaning: 'an eye turned on its side' }],
        mnemonic: 'Turn your head sideways: an eye with its pupil lines inside.',
        origin: picture('A drawing of an eye, later turned upright.'),
        readingNote: 'め on its own; 一つ目 (ひとつめ, the first one) uses め as “-th”.',
        examples: [['猫|ねこ の 目|め は 大きい|おおきい です 。', 'Cats’ eyes are big.']],
        lookalikes: ['日', '自', '貝'],
      },
    ],
  },
  {
    id: 'kj-p10',
    title: 'Everyday verbs',
    summary: 'Eat, drink, see, go, come: 食 飲 見 行 来',
    kanji: [
      {
        char: '食', meaning: 'eat; food', on: ['ショク'], kun: [r('た', 'べる')],
        components: [
          { element: '人', meaning: 'a lid (roof shape)' },
          { element: '良', meaning: 'good' },
        ],
        mnemonic: 'Under the lid of a pot, something good (良): food!',
        readingNote: 'たべる (食べる) is the verb; 食べ物 (たべもの) is food; しょく in 食堂 (しょくどう, cafeteria).',
        examples: [['朝ご飯|あさごはん を 食べます|たべます 。', 'I eat breakfast.']],
        lookalikes: ['良', '飲'],
      },
      {
        char: '飲', meaning: 'drink', on: ['イン'], kun: [r('の', 'む')],
        components: [
          { element: '飠', meaning: 'food / eating' },
          { element: '欠', meaning: 'an open, yawning mouth' },
        ],
        mnemonic: 'Next to the food (飠), a wide-open mouth (欠) gulps it down: to drink.',
        readingNote: 'のむ (飲む) is the verb; 飲み物 (のみもの) is a drink.',
        examples: [['お茶|おちゃ を 飲みます|のみます 。', 'I drink tea.']],
        lookalikes: ['食', '飯'],
      },
      {
        char: '見', meaning: 'see; look', on: ['ケン'], kun: [r('み', 'る')],
        components: [
          { element: '目', meaning: 'eye' },
          { element: '儿', meaning: 'legs' },
        ],
        mnemonic: 'A big eye (目) walking around on legs (儿), looking at everything.',
        origin: compound('An eye on top of a person’s legs: someone looking.'),
        readingNote: 'みる (見る) is the verb: 見ます (みます), 見ました (みました).',
        examples: [['テレビ を 見ます|みます 。', 'I watch TV.']],
        lookalikes: ['貝', '具'],
      },
      {
        char: '行', meaning: 'go; line', on: ['コウ', 'ギョウ'], kun: [r('い', 'く')],
        components: [
          { element: '彳', meaning: 'step / walking (left side)' },
          { element: '亍', meaning: 'step (right side)' },
        ],
        mnemonic: 'A crossroads: step left, step right — off you go!',
        origin: picture('A drawing of a crossroads.'),
        readingNote: 'いく (行く) is the verb: 行きます (いきます). こう in 銀行 (ぎんこう, bank) and 旅行 (りょこう, travel).',
        examples: [['どこ に 行きます|いきます か 。', 'Where are you going?']],
      },
      {
        char: '来', meaning: 'come; next', on: ['ライ'], kun: [r('く', 'る'), r('き', 'ます'), r('こ', 'ない')],
        components: [{ element: '来', meaning: 'a plant (looks like 米 rice with a line on top)' }],
        mnemonic: 'A rice plant (米) with a line on top: the next harvest is coming.',
        origin: picture('Originally a drawing of a wheat plant; the meaning “come” was borrowed for its sound.'),
        readingNote: 'The verb くる changes its reading: 来る (くる), 来ます (きます), 来ない (こない). らい in 来年 (らいねん, next year).',
        examples: [['友達|ともだち が 来ます|きます 。', 'A friend is coming.'], ['来年|らいねん も 来て|きて ください 。', 'Please come next year too.']],
        lookalikes: ['米', '末'],
      },
    ],
  },
];

export type { ExampleSentence };
