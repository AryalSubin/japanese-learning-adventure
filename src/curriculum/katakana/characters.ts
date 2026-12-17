import type { ExampleWord, KanaItem } from '../../types/curriculum';

/**
 * Katakana: the same 46 sounds as hiragana, written with straighter, more
 * angular strokes. Katakana is used for loanwords (コーヒー), foreign names
 * and places (アメリカ), sound effects, emphasis, and often for animal and
 * plant names in science.
 *
 * Mnemonics are invented memory aids; they make no claim about how the
 * characters developed (katakana grew out of fragments of kanji).
 *
 * Example words use only katakana taught so far. Words that need the long
 * bar ー or small ッ before their lessons carry a note; the bar is explained
 * at the very start of the katakana course.
 */

const BAR = 'ー makes the vowel before it long (explained at the start of katakana).';
const SMALL_TSU = 'The small ッ doubles the next consonant, just like っ in hiragana.';

type BasicSpec = Omit<KanaItem, 'kind' | 'moduleId' | 'group' | 'id' | 'pronunciation'> & {
  id?: string;
  hira: string;
  pronunciation?: string;
};

const basic = (spec: BasicSpec): KanaItem => {
  const { hira, id, pronunciation, ...rest } = spec;
  return {
    kind: 'kana',
    moduleId: 'katakana',
    group: 'basic',
    ...rest,
    id: id ?? `kata-${spec.romaji}`,
    pronunciation: pronunciation ?? `Exactly the same sound as hiragana ${hira} (${spec.romaji}).`,
  };
};

const ex = (kana: string, romaji: string, meaning: string, note?: string): ExampleWord => ({ kana, romaji, meaning, ...(note ? { note } : {}) });

export const BASIC_KATAKANA: readonly KanaItem[] = [
  // ── Vowels ──────────────────────────────────────────────────────────────
  basic({
    kana: 'ア', romaji: 'a', hira: 'あ', row: 'a',
    mnemonic: { story: 'The roof of an A-frame cabin with one leg dropping down: "Ah, my cabin!"', emoji: '🏕️', shape: 'A flat stroke that hooks down to the left, then a short leg falling from its middle. マ looks similar but ends in a short dot instead of a leg.' },
    examples: [ex('エア', 'ea', 'air (as in エアコン, air conditioner)')],
    confusables: ['kata-ma', 'kata-ya'],
  }),
  basic({
    kana: 'イ', romaji: 'i', hira: 'い', row: 'a',
    mnemonic: { story: 'An easel leaning on its post. "Eee, it is tipping over!"', emoji: '🖼️', shape: 'A short slash down to the left, then a straight post dropping from its middle. Two strokes, like hiragana い.' },
    examples: [],
    confusables: ['kata-ni', 'kata-to'],
  }),
  basic({
    kana: 'ウ', romaji: 'u', hira: 'う', row: 'a',
    mnemonic: { story: 'Hiragana う wearing a little crown: "Oooh, fancy!"', emoji: '👑', shape: 'A short vertical dash on top, then a roof that bends down into a hook. ワ has no dash on top; フ is a single stroke.' },
    examples: [],
    confusables: ['kata-wa', 'kata-fu'],
  }),
  basic({
    kana: 'エ', romaji: 'e', hira: 'え', row: 'a',
    mnemonic: { story: 'An elevator shaft: a top floor, a bottom floor and a cable between. "E for elevator."', emoji: '🛗', shape: 'Like a capital I: a short top line, a post, then a longer bottom line. ユ is open on the left.' },
    examples: [ex('エア', 'ea', 'air')],
    confusables: ['kata-yu', 'kata-ko'],
  }),
  basic({
    kana: 'オ', romaji: 'o', hira: 'お', row: 'a',
    mnemonic: { story: 'Someone at a crossroads throwing out one arm: "Oh! That way!"', emoji: '🙋', shape: 'A horizontal line, a vertical line with a hook, then a slash from the crossing down to the left. ホ has two short legs instead of one slash.' },
    examples: [],
    confusables: ['kata-ho', 'kata-ki'],
  }),
  // ── K row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'カ', romaji: 'ka', hira: 'か', row: 'k',
    mnemonic: { story: 'Hiragana か that lost its little dash: same "ka", fewer strokes.', emoji: '✂️', shape: 'A stroke across that hooks down, crossed by a slash to the left. It looks like the kanji 力 (power).' },
    examples: [ex('カカオ', 'kakao', 'cacao')],
    confusables: ['kata-ya', 'kata-ku'],
  }),
  basic({
    kana: 'キ', romaji: 'ki', hira: 'き', row: 'k',
    mnemonic: { story: 'An old key with two teeth on its shaft.', emoji: '🗝️', shape: 'Two horizontal lines, crossed by one vertical line. Like hiragana き without the bottom curve. チ has a slanted top instead.' },
    examples: [ex('キウイ', 'kiui', 'kiwi (fruit)')],
    confusables: ['kata-chi', 'kata-sa'],
  }),
  basic({
    kana: 'ク', romaji: 'ku', hira: 'く', row: 'k',
    mnemonic: { story: 'A cuckoo bird’s beak seen from the side, open to sing "ku-ku".', emoji: '🐦', shape: 'A short slash, then a stroke that goes right and sweeps down to the left. タ has an extra dash inside; ケ has a long leg in the middle.' },
    examples: [ex('クイズ', 'kuizu', 'quiz', 'ズ (zu) has dakuten, taught in the next chapter.')],
    confusables: ['kata-ta', 'kata-ke', 'kata-wa'],
  }),
  basic({
    kana: 'ケ', romaji: 'ke', hira: 'け', row: 'k',
    mnemonic: { story: 'A capital K that slipped and is kicking one leg out: "Ke!"', emoji: '🦵', shape: 'A slash, then a line to the right, then a long stroke falling from the middle of that line. ク has no separate leg.' },
    examples: [ex('ケア', 'kea', 'care (as in スキンケア, skin care)'), ex('ケーキ', 'kēki', 'cake', BAR)],
    confusables: ['kata-ku', 'kata-ta'],
  }),
  basic({
    kana: 'コ', romaji: 'ko', hira: 'こ', row: 'k',
    mnemonic: { story: 'The corner of a box. "Ko for corner."', emoji: '📦', shape: 'Two strokes making a box that is open on the left. ユ has a longer bottom line; ロ is closed.' },
    examples: [ex('ココア', 'kokoa', 'cocoa'), ex('エコ', 'eko', 'eco (eco-friendly)')],
    confusables: ['kata-yu', 'kata-ro'],
  }),
  // ── S row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'サ', romaji: 'sa', hira: 'さ', row: 's',
    mnemonic: { story: 'A saw hanging on two nails, its handle curving down.', emoji: '🪚', shape: 'A horizontal line crossed by two verticals; the right one is long and curves down to the left. キ has two horizontal lines.' },
    examples: [ex('サイ', 'sai', 'rhinoceros', 'Animal and plant names are often written in katakana in science and at the zoo.')],
    confusables: ['kata-se', 'kata-ki'],
  }),
  basic({
    kana: 'シ', romaji: 'shi', hira: 'し', row: 's',
    mnemonic: { story: 'A face looking up at the sky: two eyes on the LEFT, and a smile that sweeps UP. She smiles at the sun.', emoji: '🙂', shape: 'Two dots stacked on the left side, then a long stroke that rises from the bottom left toward the top right. ツ has its dots on top and its long stroke falls downward.' },
    examples: [ex('シーソー', 'shīsō', 'seesaw', BAR)],
    confusables: ['kata-tsu', 'kata-n', 'kata-so'],
  }),
  basic({
    kana: 'ス', romaji: 'su', hira: 'す', row: 's',
    mnemonic: { story: 'A sushi chef dashing off with one leg kicked back.', emoji: '🏃', shape: 'A stroke across that sweeps down to the left, then a short kick to the lower right. ヌ has an extra stroke crossing it.' },
    examples: [ex('アイス', 'aisu', 'ice cream'), ex('スイス', 'suisu', 'Switzerland'), ex('キス', 'kisu', 'kiss')],
    confusables: ['kata-nu', 'kata-ra'],
  }),
  basic({
    kana: 'セ', romaji: 'se', hira: 'せ', row: 's',
    mnemonic: { story: 'Hiragana せ that lost its right line: say "se".', emoji: '🪑', shape: 'A line across that turns down into a small hook, then a vertical that bends right at the bottom.' },
    examples: [ex('セーター', 'sētā', 'sweater', 'Uses ー and タ (next lesson).')],
    confusables: ['kata-sa', 'kata-hi'],
  }),
  basic({
    kana: 'ソ', romaji: 'so', hira: 'そ', row: 's',
    mnemonic: { story: 'Sewing: two threads falling DOWN from above onto the cloth.', emoji: '🪡', shape: 'A short dot, then a long stroke that falls from the top right down to the left. ン starts low and its long stroke rises upward.' },
    examples: [ex('ソース', 'sōsu', 'sauce', BAR)],
    confusables: ['kata-n', 'kata-tsu', 'kata-shi'],
  }),
  // ── T row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'タ', romaji: 'ta', hira: 'た', row: 't',
    mnemonic: { story: 'ク with an extra line inside, like a tag hanging from a coat hook.', emoji: '🏷️', shape: 'Like ク, plus a short stroke inside. タ and the kanji 夕 (evening) look alike.' },
    examples: [ex('タコス', 'takosu', 'tacos'), ex('タクシー', 'takushī', 'taxi', BAR)],
    confusables: ['kata-ku', 'kata-ke'],
  }),
  basic({
    kana: 'チ', romaji: 'chi', hira: 'ち', row: 't',
    mnemonic: { story: 'A cheerleader with a slanted cap, arms stretched out, on one leg: "Chi-ers!"', emoji: '📣', shape: 'A slanted stroke on top, a line across, then a vertical that curves left. テ has two flat lines and no vertical through them.' },
    examples: [ex('チーター', 'chītā', 'cheetah', BAR)],
    confusables: ['kata-te', 'kata-ki'],
  }),
  basic({
    kana: 'ツ', romaji: 'tsu', hira: 'つ', row: 't',
    mnemonic: { story: 'Three drops of a tsunami wave all falling DOWN from the top.', emoji: '🌊', shape: 'Two dots side by side along the top, then a long stroke that falls from the top right downward. シ has its dots on the left and its long stroke rises.' },
    examples: [ex('ツアー', 'tsuā', 'tour', BAR)],
    confusables: ['kata-shi', 'kata-so', 'kata-n'],
  }),
  basic({
    kana: 'テ', romaji: 'te', hira: 'て', row: 't',
    mnemonic: { story: 'A telephone pole: two wires on top, the pole leaning below.', emoji: '📞', shape: 'A short line, a longer line below it, then a stroke falling from its middle and curving left. チ has a slanted top and a vertical through the lines.' },
    examples: [ex('テキスト', 'tekisuto', 'text; textbook')],
    confusables: ['kata-chi', 'kata-ra'],
  }),
  basic({
    kana: 'ト', romaji: 'to', hira: 'と', row: 't',
    mnemonic: { story: 'A post with a tiny toe sticking out to the right.', emoji: '🦶', shape: 'A vertical line, then a short stroke out to the right. It looks like the top of hiragana と.' },
    examples: [ex('テキスト', 'tekisuto', 'text; textbook'), ex('トースト', 'tōsuto', 'toast', BAR)],
    confusables: ['kata-i', 'kata-hi'],
  }),
  // ── N row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'ナ', romaji: 'na', hira: 'な', row: 'n',
    mnemonic: { story: 'A knife and fork crossed on the table: "Na-ptime after dinner."', emoji: '🍴', shape: 'A flat line, crossed by a stroke that falls and curves to the left. メ is a slanted cross; オ has an extra slash.' },
    examples: [ex('ナイス', 'naisu', 'nice (as in "Nice shot!")')],
    confusables: ['kata-me', 'kata-ji'],
  }),
  basic({
    kana: 'ニ', romaji: 'ni', hira: 'に', row: 'n',
    mnemonic: { story: 'Two lines, and ni means two (二) in Japanese.', emoji: '✌️', shape: 'A short top line and a longer bottom line. It looks like the kanji 二 (two) and the right side of hiragana に.' },
    examples: [ex('テニス', 'tenisu', 'tennis')],
    confusables: ['kata-ko', 'kata-i'],
  }),
  basic({
    kana: 'ヌ', romaji: 'nu', hira: 'ぬ', row: 'n',
    mnemonic: { story: 'Chopsticks lifting noodles: one chopstick crosses the noodle.', emoji: '🍜', shape: 'Like ス with an extra short stroke crossing its middle. ス has no crossing stroke.' },
    examples: [ex('カヌー', 'kanū', 'canoe', BAR)],
    confusables: ['kata-su', 'kata-me'],
  }),
  basic({
    kana: 'ネ', romaji: 'ne', hira: 'ね', row: 'n',
    mnemonic: { story: 'A nest on a branch: a twig on top, the branch crossing, and a leaf hanging down.', emoji: '🪺', shape: 'A dot, a stroke across that turns down to the left, a vertical, then a short dot on the right.' },
    examples: [ex('ネクタイ', 'nekutai', 'necktie')],
    confusables: ['kata-ra', 'kata-wo'],
  }),
  basic({
    kana: 'ノ', romaji: 'no', hira: 'の', row: 'n',
    mnemonic: { story: 'One sweep of the hand saying "No!"', emoji: '🙅', shape: 'A single stroke from the top right sweeping down to the left. ソ adds a dot; メ adds a crossing stroke.' },
    examples: [ex('ノート', 'nōto', 'notebook', BAR)],
    confusables: ['kata-so', 'kata-me'],
  }),
  // ── H row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'ハ', romaji: 'ha', hira: 'は', row: 'h',
    mnemonic: { story: 'Two legs of someone laughing so hard they fall over: "Ha ha!"', emoji: '😆', shape: 'Two strokes spreading apart like a tent. Same shape as the kanji 八 (eight).' },
    examples: [ex('ハート', 'hāto', 'heart', BAR)],
    confusables: ['kata-ri', 'kata-ru'],
  }),
  basic({
    kana: 'ヒ', romaji: 'hi', hira: 'ひ', row: 'h',
    mnemonic: { story: 'A heel: a short step, then a foot sliding right along the floor. "Hee!"', emoji: '👠', shape: 'A short horizontal stroke, then a vertical that bends right at the bottom. セ has an extra line across the top.' },
    examples: [ex('コーヒー', 'kōhī', 'coffee', BAR)],
    confusables: ['kata-se', 'kata-to'],
  }),
  basic({
    kana: 'フ', romaji: 'fu', hira: 'ふ', row: 'h',
    mnemonic: { story: 'A hook hanging from the ceiling. Blow on it: "Fuu!"', emoji: '🪝', shape: 'One stroke: across, then curving down to the left. ウ and ワ have extra strokes; ラ has a separate line on top.' },
    examples: [ex('ナイフ', 'naifu', 'knife')],
    confusables: ['kata-wa', 'kata-u', 'kata-ra'],
  }),
  basic({
    kana: 'ヘ', romaji: 'he', hira: 'へ', row: 'h',
    mnemonic: { story: 'A little hill, exactly like hiragana へ. "Heh, easy!"', emoji: '⛰️', shape: 'One stroke: up and then down. ヘ and へ are written the same way; katakana ヘ is just a little sharper.' },
    examples: [ex('ヘア', 'hea', 'hair (as in ヘアカット, haircut)')],
    confusables: ['kata-ku'],
  }),
  basic({
    kana: 'ホ', romaji: 'ho', hira: 'ほ', row: 'h',
    mnemonic: { story: 'A scarecrow: a cross with two little legs. "Ho ho, said the scarecrow."', emoji: '🧑‍🌾', shape: 'A cross (十) with a hook, then two short strokes below, one on each side. オ has a single slash.' },
    examples: [ex('ホース', 'hōsu', 'hose (garden hose)', BAR)],
    confusables: ['kata-o', 'kata-ki'],
  }),
  // ── M row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'マ', romaji: 'ma', hira: 'ま', row: 'm',
    mnemonic: { story: 'Mama’s apron, folded over with one button below.', emoji: '👘', shape: 'A flat stroke that hooks down to the left, then a short dot. ア has a longer leg; ム is a pointed loop.' },
    examples: [ex('マスク', 'masuku', 'face mask'), ex('トマト', 'tomato', 'tomato')],
    confusables: ['kata-a', 'kata-mu'],
  }),
  basic({
    kana: 'ミ', romaji: 'mi', hira: 'み', row: 'm',
    mnemonic: { story: 'Three missiles flying side by side: "Mi, mi, mi!"', emoji: '🚀', shape: 'Three short strokes slanting down to the right, from top to bottom. シ has two dots and one long rising stroke.' },
    examples: [ex('ミニ', 'mini', 'mini'), ex('ミス', 'misu', 'mistake (a slip-up)')],
    confusables: ['kata-shi'],
  }),
  basic({
    kana: 'ム', romaji: 'mu', hira: 'む', row: 'm',
    mnemonic: { story: 'A cow’s nose with a ring: "Moo!"', emoji: '🐄', shape: 'A stroke down to the left that turns right, then a short dot on the right. マ is a flat hook.' },
    examples: [ex('ハム', 'hamu', 'ham')],
    confusables: ['kata-ma'],
  }),
  basic({
    kana: 'メ', romaji: 'me', hira: 'め', row: 'm',
    mnemonic: { story: 'An X marking a spot on a map: "That spot is for me!"', emoji: '❌', shape: 'A long sweep down to the left, crossed by a short stroke. ナ has a flat line; ノ has only the sweep.' },
    examples: [ex('メモ', 'memo', 'memo, note')],
    confusables: ['kata-na', 'kata-no', 'kata-nu'],
  }),
  basic({
    kana: 'モ', romaji: 'mo', hira: 'も', row: 'm',
    mnemonic: { story: 'Hiragana も standing up straight: two lines and a mop handle.', emoji: '🧹', shape: 'Two horizontal lines, then a vertical through them that bends right at the bottom.' },
    examples: [ex('メモ', 'memo', 'memo, note')],
    confusables: ['kata-se'],
  }),
  // ── Y row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'ヤ', romaji: 'ya', hira: 'や', row: 'y',
    mnemonic: { story: 'A yak’s horn: hiragana や with straight lines.', emoji: '🐃', shape: 'A stroke that hooks down, crossed by a long slash to the left. カ is similar, but ヤ’s hook is shorter and its slash starts higher.' },
    examples: [ex('タイヤ', 'taiya', 'tyre')],
    confusables: ['kata-ka', 'kata-se'],
  }),
  basic({
    kana: 'ユ', romaji: 'yu', hira: 'ゆ', row: 'y',
    mnemonic: { story: 'A chair you sit in. "Have a seat, you!"', emoji: '🪑', shape: 'A stroke across that turns down, then a long bottom line sticking out past it. コ has a short bottom and is open on the left.' },
    examples: [ex('ユーモア', 'yūmoa', 'humour', BAR)],
    confusables: ['kata-ko', 'kata-e'],
  }),
  basic({
    kana: 'ヨ', romaji: 'yo', hira: 'よ', row: 'y',
    mnemonic: { story: 'A shelf of three yo-yos, open to the left: a backwards E.', emoji: '🪀', shape: 'Three horizontal lines joined on the right side. コ has only two lines.' },
    examples: [ex('ヨーヨー', 'yōyō', 'yo-yo', BAR)],
    confusables: ['kata-ko', 'kata-yu'],
  }),
  // ── R row ───────────────────────────────────────────────────────────────
  basic({
    kana: 'ラ', romaji: 'ra', hira: 'ら', row: 'r',
    mnemonic: { story: 'A rabbit ear folded over the top of its head: hiragana ら made straight.', emoji: '🐰', shape: 'A short flat line, then a stroke across that curves down to the left. フ has no top line; ヲ has an extra line in the middle.' },
    examples: [ex('カメラ', 'kamera', 'camera')],
    confusables: ['kata-fu', 'kata-wo', 'kata-u'],
  }),
  basic({
    kana: 'リ', romaji: 'ri', hira: 'り', row: 'r',
    mnemonic: { story: 'Two reeds by a river, just like hiragana り.', emoji: '🌾', shape: 'A short left stroke and a long right stroke curving down. Almost the same as hiragana り. ソ starts with a dot instead.' },
    examples: [ex('クリスマス', 'kurisumasu', 'Christmas')],
    confusables: ['kata-so', 'kata-ru'],
  }),
  basic({
    kana: 'ル', romaji: 'ru', hira: 'る', row: 'r',
    mnemonic: { story: 'Two roots growing down; the right one curls back up.', emoji: '🌱', shape: 'A stroke falling left, then a stroke that goes down and kicks up to the right. レ is only the right half.' },
    examples: [ex('ホテル', 'hoteru', 'hotel')],
    confusables: ['kata-re', 'kata-ri', 'kata-ha'],
  }),
  basic({
    kana: 'レ', romaji: 're', hira: 'れ', row: 'r',
    mnemonic: { story: 'A tick mark on a list: "Ready!"', emoji: '✅', shape: 'One stroke straight down, then up to the right. ル has an extra stroke on the left.' },
    examples: [ex('トイレ', 'toire', 'toilet')],
    confusables: ['kata-ru', 'kata-shi'],
  }),
  basic({
    kana: 'ロ', romaji: 'ro', hira: 'ろ', row: 'r',
    mnemonic: { story: 'A small room with four walls.', emoji: '🚪', shape: 'A closed box in three strokes. It looks like the kanji 口 (mouth), which is a little bigger. コ is open on the left.' },
    examples: [ex('ヒーロー', 'hīrō', 'hero', BAR)],
    confusables: ['kata-ko'],
  }),
  // ── W row and ン ────────────────────────────────────────────────────────
  basic({
    kana: 'ワ', romaji: 'wa', hira: 'わ', row: 'w',
    mnemonic: { story: 'A wine glass seen from above: "Wa, nice wine!"', emoji: '🍷', shape: 'A short vertical, then a roof that curves down to the left. ウ has a dash on top; フ has no left vertical.' },
    examples: [ex('ワイン', 'wain', 'wine', 'ン (n) is taught in this lesson.')],
    confusables: ['kata-u', 'kata-fu', 'kata-ku'],
  }),
  basic({
    kana: 'ヲ', romaji: 'o', hira: 'を', row: 'w', id: 'kata-wo',
    pronunciation: 'Read "o", like オ. ヲ is almost never used in modern writing: the object particle is written in hiragana (を).',
    mnemonic: { story: 'ラ with a sword stroke through the middle: an old character you will rarely meet.', emoji: '🗡️', shape: 'Two horizontal lines joined on the right, then a stroke sweeping down to the left. ラ has only the top line.' },
    examples: [],
    confusables: ['kata-ra', 'kata-fu'],
  }),
  basic({
    kana: 'ン', romaji: 'n', hira: 'ん', row: 'n-final',
    mnemonic: { story: 'Humming "nnn" with your head tilted: one dot, then a stroke that rises UP from the bottom.', emoji: '🎵', shape: 'A dot, then a long stroke that starts low on the left and rises to the right. ソ’s long stroke falls from the top; シ has two dots.' },
    examples: [ex('レモン', 'remon', 'lemon'), ex('ワイン', 'wain', 'wine')],
    confusables: ['kata-so', 'kata-shi', 'kata-tsu'],
  }),
];

// ── Voiced (dakuten / handakuten) ──────────────────────────────────────────

const ROW_NOTES: Record<string, string> = {
  g: 'The k sound becomes a voiced g, as in "go", just like が in hiragana.',
  z: 'The s sound becomes z. As in hiragana, ジ is "ji".',
  d: 'The t sound becomes d. ヂ and ヅ are rare and sound like ジ and ズ.',
  b: 'The h sound becomes b, as in "bus".',
  p: 'The small circle turns h into p, as in "pen".',
};

const voiced = (kana: string, romaji: string, row: string, base: string, examples: ExampleWord[], id?: string): KanaItem => ({
  kind: 'kana',
  moduleId: 'katakana',
  id: id ?? `kata-${romaji}`,
  kana,
  romaji,
  group: row === 'p' ? 'handakuten' : 'dakuten',
  row,
  baseId: base,
  pronunciation: ROW_NOTES[row] ?? '',
  examples,
});

export const DAKUTEN_KATAKANA: readonly KanaItem[] = [
  voiced('ガ', 'ga', 'g', 'kata-ka', [ex('ガム', 'gamu', 'chewing gum')]),
  voiced('ギ', 'gi', 'g', 'kata-ki', [ex('ギター', 'gitā', 'guitar', BAR)]),
  voiced('グ', 'gu', 'g', 'kata-ku', [ex('グラス', 'gurasu', 'glass (for drinking)')]),
  voiced('ゲ', 'ge', 'g', 'kata-ke', [ex('ゲーム', 'gēmu', 'game', BAR)]),
  voiced('ゴ', 'go', 'g', 'kata-ko', [ex('ゴルフ', 'gorufu', 'golf')]),
  voiced('ザ', 'za', 'z', 'kata-sa', [ex('デザイン', 'dezain', 'design', 'デ (de) is in the next lesson.')]),
  voiced('ジ', 'ji', 'z', 'kata-shi', [ex('ジム', 'jimu', 'gym')]),
  voiced('ズ', 'zu', 'z', 'kata-su', [ex('サイズ', 'saizu', 'size'), ex('クイズ', 'kuizu', 'quiz')]),
  voiced('ゼ', 'ze', 'z', 'kata-se', [ex('ゼロ', 'zero', 'zero')]),
  voiced('ゾ', 'zo', 'z', 'kata-so', [ex('アマゾン', 'amazon', 'the Amazon')]),
  voiced('ダ', 'da', 'd', 'kata-ta', [ex('ダンス', 'dansu', 'dance')]),
  voiced('ヂ', 'ji', 'd', 'kata-chi', [], 'kata-dji'),
  voiced('ヅ', 'zu', 'd', 'kata-tsu', [], 'kata-dzu'),
  voiced('デ', 'de', 'd', 'kata-te', [ex('デザイン', 'dezain', 'design'), ex('モデル', 'moderu', 'model')]),
  voiced('ド', 'do', 'd', 'kata-to', [ex('ドア', 'doa', 'door')]),
  voiced('バ', 'ba', 'b', 'kata-ha', [ex('バス', 'basu', 'bus'), ex('バナナ', 'banana', 'banana')]),
  voiced('ビ', 'bi', 'b', 'kata-hi', [ex('テレビ', 'terebi', 'television')]),
  voiced('ブ', 'bu', 'b', 'kata-fu', [ex('テーブル', 'tēburu', 'table', BAR)]),
  voiced('ベ', 'be', 'b', 'kata-he', [ex('ベル', 'beru', 'bell')]),
  voiced('ボ', 'bo', 'b', 'kata-ho', [ex('ボタン', 'botan', 'button')]),
  voiced('パ', 'pa', 'p', 'kata-ha', [ex('パン', 'pan', 'bread')]),
  voiced('ピ', 'pi', 'p', 'kata-hi', [ex('ピアノ', 'piano', 'piano'), ex('ピザ', 'piza', 'pizza')]),
  voiced('プ', 'pu', 'p', 'kata-fu', [ex('プール', 'pūru', 'swimming pool', BAR)]),
  voiced('ペ', 'pe', 'p', 'kata-he', [ex('ペン', 'pen', 'pen')]),
  voiced('ポ', 'po', 'p', 'kata-ho', [ex('ポスト', 'posuto', 'postbox')]),
];

// ── Yōon ────────────────────────────────────────────────────────────────────

const yoon = (kana: string, romaji: string, row: string, base: string, examples: ExampleWord[] = []): KanaItem => ({
  kind: 'kana',
  moduleId: 'katakana',
  id: `kata-${romaji}`,
  kana,
  romaji,
  group: 'yoon',
  row,
  baseId: base,
  pronunciation: `One quick beat: "${romaji}", exactly like the hiragana combination. The small ャ ュ ョ sit low and are half size.`,
  examples,
});

export const YOON_KATAKANA: readonly KanaItem[] = [
  yoon('キャ', 'kya', 'ky', 'kata-ki', [ex('キャベツ', 'kyabetsu', 'cabbage')]),
  yoon('キュ', 'kyu', 'ky', 'kata-ki', [ex('キュート', 'kyūto', 'cute', BAR)]),
  yoon('キョ', 'kyo', 'ky', 'kata-ki'),
  yoon('シャ', 'sha', 'sh', 'kata-shi', [ex('シャツ', 'shatsu', 'shirt')]),
  yoon('シュ', 'shu', 'sh', 'kata-shi', [ex('シューズ', 'shūzu', 'shoes, sneakers', BAR)]),
  yoon('ショ', 'sho', 'sh', 'kata-shi', [ex('ショー', 'shō', 'show', BAR)]),
  yoon('チャ', 'cha', 'ch', 'kata-chi', [ex('チャンス', 'chansu', 'chance')]),
  yoon('チュ', 'chu', 'ch', 'kata-chi', [ex('チューリップ', 'chūrippu', 'tulip', `${BAR} ${SMALL_TSU}`)]),
  yoon('チョ', 'cho', 'ch', 'kata-chi', [ex('チョコ', 'choko', 'chocolate (short for チョコレート)')]),
  yoon('ニャ', 'nya', 'ny', 'kata-ni'),
  yoon('ニュ', 'nyu', 'ny', 'kata-ni', [ex('ニュース', 'nyūsu', 'news', BAR)]),
  yoon('ニョ', 'nyo', 'ny', 'kata-ni'),
  yoon('ヒャ', 'hya', 'hy', 'kata-hi'),
  yoon('ヒュ', 'hyu', 'hy', 'kata-hi'),
  yoon('ヒョ', 'hyo', 'hy', 'kata-hi'),
  yoon('ミャ', 'mya', 'my', 'kata-mi', [ex('ミャンマー', 'myanmā', 'Myanmar', BAR)]),
  yoon('ミュ', 'myu', 'my', 'kata-mi', [ex('ミュージカル', 'myūjikaru', 'musical', BAR)]),
  yoon('ミョ', 'myo', 'my', 'kata-mi'),
  yoon('リャ', 'rya', 'ry', 'kata-ri'),
  yoon('リュ', 'ryu', 'ry', 'kata-ri', [ex('リュック', 'ryukku', 'backpack', SMALL_TSU)]),
  yoon('リョ', 'ryo', 'ry', 'kata-ri'),
  yoon('ギャ', 'gya', 'gy', 'kata-gi', [ex('ギャグ', 'gyagu', 'gag, joke')]),
  yoon('ギュ', 'gyu', 'gy', 'kata-gi'),
  yoon('ギョ', 'gyo', 'gy', 'kata-gi'),
  yoon('ジャ', 'ja', 'j', 'kata-ji', [ex('ジャム', 'jamu', 'jam')]),
  yoon('ジュ', 'ju', 'j', 'kata-ji', [ex('ジュース', 'jūsu', 'juice', BAR)]),
  yoon('ジョ', 'jo', 'j', 'kata-ji', [ex('ジョギング', 'jogingu', 'jogging')]),
  yoon('ビャ', 'bya', 'by', 'kata-bi'),
  yoon('ビュ', 'byu', 'by', 'kata-bi', [ex('デビュー', 'debyū', 'debut', BAR)]),
  yoon('ビョ', 'byo', 'by', 'kata-bi'),
  yoon('ピャ', 'pya', 'py', 'kata-pi'),
  yoon('ピュ', 'pyu', 'py', 'kata-pi', [ex('コンピューター', 'konpyūtā', 'computer', BAR)]),
  yoon('ピョ', 'pyo', 'py', 'kata-pi'),
];

// ── Extended combinations for foreign sounds ────────────────────────────────

const extended = (kana: string, romaji: string, base: string, pronunciation: string, examples: ExampleWord[]): KanaItem => ({
  kind: 'kana',
  moduleId: 'katakana',
  id: `kata-x-${romaji}`,
  kana,
  romaji,
  group: 'extended',
  row: 'x',
  baseId: base,
  pronunciation,
  examples,
});

export const EXTENDED_KATAKANA: readonly KanaItem[] = [
  extended('ファ', 'fa', 'kata-fu', 'フ plus a small ァ makes "fa", a sound Japanese words do not have. One beat.', [ex('ファン', 'fan', 'fan (supporter)')]),
  extended('フィ', 'fi', 'kata-fu', 'フ plus a small ィ: "fi", as in "film".', [ex('フィルム', 'firumu', 'film')]),
  extended('フェ', 'fe', 'kata-fu', 'フ plus a small ェ: "fe", as in "café".', [ex('カフェ', 'kafe', 'café')]),
  extended('フォ', 'fo', 'kata-fu', 'フ plus a small ォ: "fo", as in "fork".', [ex('フォーク', 'fōku', 'fork', BAR)]),
  extended('ティ', 'ti', 'kata-te', 'テ plus a small ィ: "ti", as in "tea". Without it, Japanese only has チ (chi).', [ex('ティッシュ', 'tisshu', 'tissue', SMALL_TSU)]),
  extended('ディ', 'di', 'kata-de', 'デ plus a small ィ: "di", as in "dinner".', [ex('ディナー', 'dinā', 'dinner', BAR)]),
  extended('ウィ', 'wi', 'kata-u', 'ウ plus a small ィ: "wi", as in "Wi-Fi".', [ex('ハロウィン', 'harowin', 'Halloween')]),
  extended('ウェ', 'we', 'kata-u', 'ウ plus a small ェ: "we", as in "web".', [ex('ウェブ', 'webu', 'web (the internet)')]),
  extended('ウォ', 'wo', 'kata-u', 'ウ plus a small ォ: "wo", as in "walk".', [ex('ウォーキング', 'wōkingu', 'walking (exercise)', BAR)]),
  extended('チェ', 'che', 'kata-chi', 'チ plus a small ェ: "che", as in "check".', [ex('チェス', 'chesu', 'chess')]),
  extended('シェ', 'she', 'kata-shi', 'シ plus a small ェ: "she", as in "shepherd".', [ex('シェフ', 'shefu', 'chef')]),
  extended('ジェ', 'je', 'kata-ji', 'ジ plus a small ェ: "je", as in "jet".', [ex('ジェット', 'jetto', 'jet', SMALL_TSU)]),
  extended('ヴ', 'vu', 'kata-u', 'ウ with dakuten: a "v" sound. Many people still say it like ブ (bu), and many words are also spelled with バ行 (バイオリン).', [ex('ヴァイオリン', 'vaiorin', 'violin', 'Also commonly written バイオリン.')]),
];
