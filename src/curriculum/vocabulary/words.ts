import type { ExampleSentence, WordCategory, WordItem } from '../../types/curriculum';
import { kanaToRomaji } from '../../utils/kana';

/**
 * Everyday vocabulary in 20 topics, written the way Japanese people normally
 * write each word: kanji where kanji is usual (犬, 学校), hiragana where kana
 * is usual (うさぎ, りんご), katakana for loanwords (コーヒー). `kana` always
 * holds the reading; `written` holds the normal spelling when it differs.
 *
 * Words already in the course (beginner words, "Nature Method" book words)
 * are not repeated here: they are enriched in place by `patches.ts`, so
 * existing progress keeps counting.
 *
 * Example sentences use learner markup (see JpMarkup): `漢字|かんじ` for
 * readings, separate tokens for particles.
 */

interface Opts {
  romaji?: string;
  note?: string;
  loanword?: boolean;
}

const w = (
  id: string,
  kana: string,
  written: string,
  meaning: string,
  category: WordCategory,
  example?: [ja: string, en: string],
  opts: Opts = {},
): WordItem => ({
  kind: 'word',
  moduleId: 'vocabulary',
  id: `word-${id}`,
  kana,
  romaji: opts.romaji ?? kanaToRomaji(kana),
  meaning,
  category,
  ...(written && written !== kana ? { written } : {}),
  ...(example ? { example: { ja: example[0], en: example[1] } satisfies ExampleSentence } : {}),
  ...(opts.note ? { note: opts.note } : {}),
  ...(opts.loanword ? { loanword: true } : {}),
});

export const ANIMAL_WORDS_EXTRA: readonly WordItem[] = [
  w('ushi', 'うし', '牛', 'cow', 'animals', ['牛|うし は 大きい|おおきい です 。', 'Cows are big.']),
  w('saru', 'さる', '猿', 'monkey', 'animals', ['山|やま に 猿|さる が います 。', 'There are monkeys in the mountains.']),
  w('pengin', 'ペンギン', '', 'penguin', 'animals', ['ペンギン は 飛べません|とべません 。', 'Penguins can’t fly.']),
  w('raion', 'ライオン', '', 'lion', 'animals', ['ライオン は 強い|つよい です 。', 'Lions are strong.']),
  w('kitsune', 'きつね', '', 'fox', 'animals', ['きつね の しっぽ は 大きい|おおきい です 。', 'A fox’s tail is big.'], { note: 'Usually written in kana; the kanji 狐 is rare.' }),
  w('tanuki', 'たぬき', '', 'tanuki (raccoon dog)', 'animals', undefined, { note: 'A real animal and a famous character in Japanese folk tales.' }),
  w('fukurou', 'ふくろう', '', 'owl', 'animals', ['ふくろう は 夜|よる に 起きて|おきて います 。', 'Owls are awake at night.']),
  w('doubutsu', 'どうぶつ', '動物', 'animal', 'animals', ['動物|どうぶつ が 好き|すき です か 。', 'Do you like animals?']),
  w('kame', 'かめ', '亀', 'turtle, tortoise', 'animals', ['亀|かめ は ゆっくり 歩きます|あるきます 。', 'Turtles walk slowly.']),
  w('nezumi', 'ねずみ', '', 'mouse, rat', 'animals'),
];

export const FOOD_WORDS_EXTRA: readonly WordItem[] = [
  w('juusu', 'ジュース', '', 'juice', 'food', ['オレンジ ジュース が 好き|すき です 。', 'I like orange juice.'], { loanword: true }),
  w('kudamono', 'くだもの', '果物', 'fruit', 'food', ['果物|くだもの が 大好き|だいすき です 。', 'I love fruit.']),
  w('oishii', 'おいしい', '', 'delicious, tasty', 'food', ['この ケーキ 、 おいしい ！', 'This cake is delicious!'], { note: 'Often written in kana; 美味しい also exists.' }),
  w('tabemono', 'たべもの', '食べ物', 'food', 'food', ['好き|すき な 食べ物|たべもの は 何|なん です か 。', 'What food do you like?']),
  w('nomimono', 'のみもの', '飲み物', 'drink, beverage', 'food', ['飲み物|のみもの は 何|なに が いい です か 。', 'What would you like to drink?']),
  w('misoshiru', 'みそしる', 'みそ汁', 'miso soup', 'food', ['毎朝|まいあさ みそ汁|みそしる を 飲みます|のみます 。', 'I have miso soup every morning.'], { note: 'Japanese say you “drink” soup: 飲みます.' }),
  w('asagohan', 'あさごはん', '朝ご飯', 'breakfast', 'food', ['朝ご飯|あさごはん は パン です 。', 'Breakfast is bread.']),
  w('hirugohan', 'ひるごはん', '昼ご飯', 'lunch', 'food', ['一緒|いっしょ に 昼ご飯|ひるごはん を 食べません|たべません か 。', 'Shall we have lunch together?']),
  w('bangohan', 'ばんごはん', '晩ご飯', 'dinner', 'food', ['今日|きょう の 晩ご飯|ばんごはん は カレー です 。', 'Tonight’s dinner is curry.']),
  w('amai', 'あまい', '甘い', 'sweet', 'food', ['この チョコ は とても 甘い|あまい です 。', 'This chocolate is very sweet.']),
  w('karai', 'からい', '辛い', 'spicy, hot', 'food', ['この カレー は 辛い|からい です ね 。', 'This curry is spicy, isn’t it?']),
  w('bentou', 'おべんとう', 'お弁当', 'boxed lunch (bentō)', 'food', ['お弁当|おべんとう を 作りました|つくりました 。', 'I made a boxed lunch.'], { note: 'Usually said with the polite お in front.' }),
  w('hashi', 'はし', '箸', 'chopsticks', 'food', ['箸|はし で 食べます|たべます 。', 'I eat with chopsticks.']),
  w('osake', 'おさけ', 'お酒', 'alcohol; sake', 'food', ['お酒|おさけ は 飲みません|のみません 。', 'I don’t drink alcohol.']),
];

export const FAMILY_WORDS: readonly WordItem[] = [
  w('haha', 'はは', '母', 'my mother', 'family', ['母|はは は 先生|せんせい です 。', 'My mother is a teacher.'], { note: 'Use 母 for your own mother when talking to others, and お母さん for someone else’s mother (or to call your own).' }),
  w('chichi', 'ちち', '父', 'my father', 'family', ['父|ちち は 会社員|かいしゃいん です 。', 'My father is an office worker.'], { note: 'Use 父 for your own father, お父さん for someone else’s.' }),
  w('okaasan', 'おかあさん', 'お母さん', 'mother (polite)', 'family', ['お母さん|おかあさん 、 ただいま ！', 'Mum, I’m home!']),
  w('otousan', 'おとうさん', 'お父さん', 'father (polite)', 'family', ['お父さん|おとうさん は どこ です か 。', 'Where is Dad?']),
  w('ani', 'あに', '兄', 'my older brother', 'family', ['兄|あに は 大学生|だいがくせい です 。', 'My older brother is a university student.']),
  w('ane', 'あね', '姉', 'my older sister', 'family', ['姉|あね は 東京|とうきょう に います 。', 'My older sister is in Tokyo.']),
  w('otouto', 'おとうと', '弟', 'younger brother', 'family', ['弟|おとうと は サッカー が 好き|すき です 。', 'My little brother likes soccer.']),
  w('imouto', 'いもうと', '妹', 'younger sister', 'family', ['妹|いもうと は 十歳|じゅっさい です 。', 'My little sister is ten.']),
  w('oniisan', 'おにいさん', 'お兄さん', 'older brother (polite)', 'family', ['お兄さん|おにいさん は 背|せ が 高い|たかい です ね 。', 'Your brother is tall, isn’t he?']),
  w('oneesan', 'おねえさん', 'お姉さん', 'older sister (polite)', 'family', ['お姉さん|おねえさん は やさしい です 。', 'Your sister is kind.']),
  w('ojiisan', 'おじいさん', '', 'grandfather; old man', 'family', ['おじいさん は 毎朝|まいあさ 散歩|さんぽ します 。', 'Grandpa takes a walk every morning.']),
  w('obaasan', 'おばあさん', '', 'grandmother; old woman', 'family', ['おばあさん の 料理|りょうり は おいしい です 。', 'Grandma’s cooking is delicious.']),
  w('kodomo', 'こども', '子ども', 'child', 'family', ['公園|こうえん に 子ども|こども が たくさん います 。', 'There are lots of children in the park.'], { note: 'Also written 子供.' }),
  w('kyoudai', 'きょうだい', '兄弟', 'siblings', 'family', ['兄弟|きょうだい が います か 。', 'Do you have any brothers or sisters?']),
];

export const PEOPLE_WORDS_EXTRA: readonly WordItem[] = [
  w('gakusei', 'がくせい', '学生', 'student', 'people', ['私|わたし は 学生|がくせい です 。', 'I am a student.']),
  w('watashi', 'わたし', '私', 'I, me', 'people', ['これ は 私|わたし の かばん です 。', 'This is my bag.']),
  w('anata', 'あなた', '', 'you', 'people', ['あなた の 名前|なまえ は 何|なん です か 。', 'What is your name?'], { note: 'あなた can sound distant. Japanese speakers usually use the person’s name + さん instead.' }),
  w('minna', 'みんな', '', 'everyone', 'people', ['みんな で 食べましょう|たべましょう 。', 'Let’s all eat together.']),
  w('otokonohito', 'おとこのひと', '男の人', 'man', 'people', ['あの 男の人|おとこのひと は 誰|だれ です か 。', 'Who is that man?']),
  w('onnanohito', 'おんなのひと', '女の人', 'woman', 'people', ['あの 女の人|おんなのひと は 先生|せんせい です 。', 'That woman is a teacher.']),
  w('isha', 'いしゃ', '医者', 'doctor', 'people', ['兄|あに は 医者|いしゃ です 。', 'My older brother is a doctor.']),
  w('tenin', 'てんいん', '店員', 'shop assistant', 'people', ['店員|てんいん さん に 聞きましょう|ききましょう 。', 'Let’s ask the shop assistant.']),
  w('nihonjin', 'にほんじん', '日本人', 'Japanese person', 'people', ['ミカ さん は 日本人|にほんじん です 。', 'Mika is Japanese.']),
  w('namae', 'なまえ', '名前', 'name', 'people', ['ここ に 名前|なまえ を 書いて|かいて ください 。', 'Please write your name here.']),
];

export const GREETING_WORDS_EXTRA: readonly WordItem[] = [
  w('hajimemashite', 'はじめまして', '', 'nice to meet you (first meeting)', 'greeting', ['はじめまして 、 ハナ です 。', 'Nice to meet you, I’m Hana.']),
  w('yoroshiku', 'よろしくおねがいします', 'よろしくお願いします', 'pleased to meet you; please treat me kindly', 'greeting', ['よろしく お願いします|おねがいします 。', 'Pleased to meet you.'], { romaji: 'yoroshiku onegaishimasu', note: 'Said after introducing yourself, and when asking a favour.' }),
  w('itadakimasu', 'いただきます', '', '“Let’s eat” (said before eating)', 'greeting', ['いただきます ！', 'Let’s eat! (before a meal)'], { note: 'A thank-you for the food, said with hands together before eating.' }),
  w('gochisousama', 'ごちそうさまでした', '', '“Thank you for the meal” (after eating)', 'greeting', ['ごちそうさまでした 。', 'Thank you for the meal.'], { romaji: 'gochisōsama deshita' }),
  w('oyasuminasai', 'おやすみなさい', '', 'good night', 'greeting', ['おやすみなさい 、 また 明日|あした 。', 'Good night, see you tomorrow.'], { note: 'Casual: おやすみ.' }),
  w('ittekimasu', 'いってきます', '', '“I’m off!” (leaving home)', 'greeting', ['いってきます ！', 'I’m off!'], { romaji: 'itte kimasu', note: 'The family answers いってらっしゃい (“see you later”).' }),
  w('tadaima', 'ただいま', '', '“I’m home!”', 'greeting', ['ただいま ！', 'I’m home!'], { note: 'The family answers おかえり(なさい) (“welcome back”).' }),
  w('gomennasai', 'ごめんなさい', '', 'I’m sorry', 'greeting', ['遅れて|おくれて ごめんなさい 。', 'Sorry I’m late.'], { note: 'Casual: ごめん. すみません is more polite with strangers.' }),
  w('ogenkidesuka', 'おげんきですか', 'お元気ですか', 'How are you?', 'greeting', ['お元気|おげんき です か 。', 'How are you?'], { romaji: 'ogenki desu ka', note: 'Used when you have not seen someone for a while, not as a daily “how are you”.' }),
  w('jaane', 'じゃあね', '', 'see you! (casual)', 'greeting', ['じゃあね 、 また 明日|あした ！', 'See you tomorrow!'], { romaji: 'jā ne' }),
  w('douzo', 'どうぞ', '', 'please, go ahead; here you are', 'greeting', ['どうぞ 、 座って|すわって ください 。', 'Please, have a seat.']),
  w('douitashimashite', 'どういたしまして', '', 'you’re welcome', 'greeting', ['どういたしまして 。', 'You’re welcome.'], { romaji: 'dō itashimashite' }),
  w('ohayougozaimasu', 'おはようございます', '', 'good morning (polite)', 'greeting', ['先生|せんせい 、 おはよう ございます 。', 'Good morning, teacher.'], { romaji: 'ohayō gozaimasu' }),
];

export const NUMBER_WORDS: readonly WordItem[] = [
  w('ichi', 'いち', '一', 'one', 'numbers', ['一月|いちがつ は 寒い|さむい です 。', 'January is cold.']),
  w('ni', 'に', '二', 'two', 'numbers', ['二月|にがつ に 雪|ゆき が 降ります|ふります 。', 'It snows in February.']),
  w('san', 'さん', '三', 'three', 'numbers', ['三時|さんじ に 会いましょう|あいましょう 。', 'Let’s meet at three.']),
  w('yon', 'よん', '四', 'four', 'numbers', ['四|よん ページ を 見て|みて ください 。', 'Please look at page four.'], { note: '四 is read よん, し or よ: 四時 (よじ, four o’clock), 四人 (よにん, four people).' }),
  w('go', 'ご', '五', 'five', 'numbers', ['五時|ごじ に 帰ります|かえります 。', 'I go home at five.']),
  w('roku', 'ろく', '六', 'six', 'numbers', ['六時|ろくじ に 起きます|おきます 。', 'I get up at six.']),
  w('nana', 'なな', '七', 'seven', 'numbers', ['七時|しちじ に 朝ご飯|あさごはん を 食べます|たべます 。', 'I have breakfast at seven.'], { note: '七 is なな or しち. For clock times it is しち: 七時 (しちじ).' }),
  w('hachi', 'はち', '八', 'eight', 'numbers', ['八時|はちじ に 学校|がっこう へ 行きます|いきます 。', 'I go to school at eight.']),
  w('kyuu', 'きゅう', '九', 'nine', 'numbers', ['九|きゅう 番|ばん の バス です 。', 'It’s the number 9 bus.'], { note: '九 is きゅう or く. Nine o’clock is 九時 (くじ).' }),
  w('hyaku', 'ひゃく', '百', 'hundred', 'numbers', ['この ペン は 百円|ひゃくえん です 。', 'This pen is 100 yen.']),
  w('sen', 'せん', '千', 'thousand', 'numbers', ['チケット は 千円|せんえん です 。', 'The ticket is 1,000 yen.']),
  w('ichiman', 'いちまん', '一万', 'ten thousand', 'numbers', ['この かばん は 一万円|いちまんえん です 。', 'This bag is 10,000 yen.'], { note: 'Japanese counts large numbers in groups of four digits: 万 = 10,000.' }),
  w('futatsu', 'ふたつ', '二つ', 'two (things)', 'numbers', ['コーヒー を 二つ|ふたつ ください 。', 'Two coffees, please.']),
  w('mittsu', 'みっつ', '三つ', 'three (things)', 'numbers', ['ケーキ が 三つ|みっつ あります 。', 'There are three cakes.']),
];

export const COLOR_WORDS: readonly WordItem[] = [
  w('shiro', 'しろ', '白', 'white', 'colors', ['白|しろ が 好き|すき です 。', 'I like white.']),
  w('kuro', 'くろ', '黒', 'black', 'colors', ['黒|くろ の 猫|ねこ が います 。', 'There is a black cat.']),
  w('kiiro', 'きいろ', '黄色', 'yellow', 'colors', ['バナナ は 黄色|きいろ です 。', 'Bananas are yellow.']),
  w('midori', 'みどり', '緑', 'green', 'colors', ['公園|こうえん は 緑|みどり が きれい です 。', 'The green in the park is beautiful.']),
  w('chairo', 'ちゃいろ', '茶色', 'brown', 'colors', ['茶色|ちゃいろ の 犬|いぬ です 。', 'It’s a brown dog.']),
  w('pinku', 'ピンク', '', 'pink', 'colors', ['桜|さくら は ピンク です 。', 'Cherry blossoms are pink.'], { loanword: true }),
  w('murasaki', 'むらさき', '紫', 'purple', 'colors'),
  w('shiroi', 'しろい', '白い', 'white (adj.)', 'colors', ['白い|しろい シャツ を 買いました|かいました 。', 'I bought a white shirt.']),
  w('kuroi', 'くろい', '黒い', 'black (adj.)', 'colors', ['黒い|くろい かばん は 私|わたし の です 。', 'The black bag is mine.']),
  w('aoi', 'あおい', '青い', 'blue (adj.)', 'colors', ['空|そら が 青い|あおい です 。', 'The sky is blue.']),
  w('iro', 'いろ', '色', 'colour', 'colors', ['何色|なにいろ が 好き|すき です か 。', 'What colour do you like?']),
];

export const PLACE_WORDS_EXTRA: readonly WordItem[] = [
  w('ginkou', 'ぎんこう', '銀行', 'bank', 'places', ['銀行|ぎんこう は 駅|えき の 前|まえ です 。', 'The bank is in front of the station.']),
  w('kouen', 'こうえん', '公園', 'park', 'places', ['公園|こうえん で 散歩|さんぽ します 。', 'I take a walk in the park.']),
  w('mise', 'みせ', '店', 'shop, store', 'places', ['あの 店|みせ は 安い|やすい です 。', 'That shop is cheap.']),
  w('resutoran', 'レストラン', '', 'restaurant', 'places', ['レストラン で 晩ご飯|ばんごはん を 食べました|たべました 。', 'We had dinner at a restaurant.'], { loanword: true }),
  w('suupaa', 'スーパー', '', 'supermarket', 'places', ['スーパー で 野菜|やさい を 買います|かいます 。', 'I buy vegetables at the supermarket.'], { loanword: true, note: 'Short for スーパーマーケット.' }),
  w('konbini', 'コンビニ', '', 'convenience store', 'places', ['コンビニ は 二十四|にじゅうよ 時間|じかん です 。', 'The convenience store is open 24 hours.'], { loanword: true, note: 'Short for コンビニエンスストア.' }),
  w('toshokan', 'としょかん', '図書館', 'library', 'places', ['図書館|としょかん で 本|ほん を 読みます|よみます 。', 'I read books at the library.']),
  w('yuubinkyoku', 'ゆうびんきょく', '郵便局', 'post office', 'places', ['郵便局|ゆうびんきょく は どこ です か 。', 'Where is the post office?']),
  w('toire', 'トイレ', '', 'toilet, restroom', 'places', ['すみません 、 トイレ は どこ です か 。', 'Excuse me, where is the restroom?'], { loanword: true }),
  w('heya', 'へや', '部屋', 'room', 'places', ['私|わたし の 部屋|へや は 小さい|ちいさい です 。', 'My room is small.']),
  w('machi', 'まち', '町', 'town', 'places', ['この 町|まち が 好き|すき です 。', 'I like this town.']),
  w('kuni', 'くに', '国', 'country', 'places', ['どこ の 国|くに から 来ました|きました か 。', 'Which country are you from?']),
  w('daigaku', 'だいがく', '大学', 'university', 'places', ['兄|あに は 大学|だいがく で 勉強|べんきょう して います 。', 'My brother studies at university.']),
  w('kafe', 'カフェ', '', 'café', 'places', ['カフェ で コーヒー を 飲みます|のみます 。', 'I drink coffee at a café.'], { loanword: true }),
];

export const TRANSPORT_WORDS: readonly WordItem[] = [
  w('densha', 'でんしゃ', '電車', 'train', 'transport', ['電車|でんしゃ で 学校|がっこう へ 行きます|いきます 。', 'I go to school by train.']),
  w('kuruma', 'くるま', '車', 'car', 'transport', ['父|ちち の 車|くるま は 白い|しろい です 。', 'My father’s car is white.']),
  w('jitensha', 'じてんしゃ', '自転車', 'bicycle', 'transport', ['自転車|じてんしゃ で 駅|えき まで 行きます|いきます 。', 'I ride my bike to the station.']),
  w('hikouki', 'ひこうき', '飛行機', 'aeroplane', 'transport', ['飛行機|ひこうき で 日本|にほん へ 行きます|いきます 。', 'I’m flying to Japan.']),
  w('fune', 'ふね', '船', 'ship, boat', 'transport', ['船|ふね で 島|しま へ 行きました|いきました 。', 'We went to the island by boat.']),
  w('chikatetsu', 'ちかてつ', '地下鉄', 'subway, underground', 'transport', ['地下鉄|ちかてつ は 速い|はやい です 。', 'The subway is fast.']),
  w('kippu', 'きっぷ', '切符', 'ticket (train, bus)', 'transport', ['切符|きっぷ を 買いました|かいました か 。', 'Did you buy a ticket?']),
  w('michi', 'みち', '道', 'road, way', 'transport', ['道|みち が わかりません 。', 'I don’t know the way.']),
  w('shingou', 'しんごう', '信号', 'traffic light', 'transport', ['信号|しんごう は 赤|あか です 。 止まって|とまって ！', 'The light is red. Stop!']),
];

export const SCHOOL_WORDS: readonly WordItem[] = [
  w('hon', 'ほん', '本', 'book', 'school', ['この 本|ほん は 面白い|おもしろい です 。', 'This book is interesting.']),
  w('nooto', 'ノート', '', 'notebook', 'school', ['ノート に 書いて|かいて ください 。', 'Please write it in your notebook.'], { loanword: true }),
  w('enpitsu', 'えんぴつ', '鉛筆', 'pencil', 'school', ['鉛筆|えんぴつ を 貸して|かして ください 。', 'Please lend me a pencil.']),
  w('tsukue', 'つくえ', '机', 'desk', 'school', ['机|つくえ の 上|うえ に 本|ほん が あります 。', 'There is a book on the desk.']),
  w('isu', 'いす', '', 'chair', 'school', ['いす に 座って|すわって ください 。', 'Please sit on the chair.'], { note: 'Usually written in kana; 椅子 also exists.' }),
  w('jugyou', 'じゅぎょう', '授業', 'class, lesson', 'school', ['授業|じゅぎょう は 九時|くじ から です 。', 'Class starts at nine.']),
  w('shukudai', 'しゅくだい', '宿題', 'homework', 'school', ['宿題|しゅくだい を しました か 。', 'Did you do your homework?']),
  w('kyoushitsu', 'きょうしつ', '教室', 'classroom', 'school', ['教室|きょうしつ に 誰|だれ も いません 。', 'There is nobody in the classroom.']),
  w('nihongo', 'にほんご', '日本語', 'Japanese (language)', 'school', ['日本語|にほんご は 楽しい|たのしい です 。', 'Japanese is fun.']),
  w('eigo', 'えいご', '英語', 'English (language)', 'school', ['英語|えいご が 話せます|はなせます か 。', 'Can you speak English?']),
  w('benkyou', 'べんきょう', '勉強', 'study', 'school', ['毎日|まいにち 日本語|にほんご を 勉強|べんきょう します 。', 'I study Japanese every day.'], { note: 'Add します to make the verb: 勉強します (to study).' }),
  w('kaban', 'かばん', '', 'bag', 'school', ['かばん の 中|なか に 何|なに が あります か 。', 'What is in the bag?']),
  w('jisho', 'じしょ', '辞書', 'dictionary', 'school', ['辞書|じしょ で 調べましょう|しらべましょう 。', 'Let’s look it up in the dictionary.']),
  w('keshigomu', 'けしごむ', '消しゴム', 'eraser', 'school'),
];

export const WORK_WORDS: readonly WordItem[] = [
  w('shigoto', 'しごと', '仕事', 'work, job', 'work', ['仕事|しごと は 何時|なんじ まで です か 。', 'Until what time is work?']),
  w('kaisha', 'かいしゃ', '会社', 'company', 'work', ['会社|かいしゃ は 駅|えき の 近く|ちかく です 。', 'The company is near the station.']),
  w('kaishain', 'かいしゃいん', '会社員', 'office worker, company employee', 'work', ['父|ちち は 会社員|かいしゃいん です 。', 'My father is an office worker.']),
  w('ofisu', 'オフィス', '', 'office', 'work', ['オフィス は 三階|さんがい です 。', 'The office is on the third floor.'], { loanword: true }),
  w('meishi', 'めいし', '名刺', 'business card', 'work', ['これ は 私|わたし の 名刺|めいし です 。', 'This is my business card.']),
  w('senpai', 'せんぱい', '先輩', 'senior (colleague or student)', 'work', ['先輩|せんぱい に 聞きました|ききました 。', 'I asked my senior.']),
  w('shachou', 'しゃちょう', '社長', 'company president', 'work', ['社長|しゃちょう は 今|いま 会議|かいぎ です 。', 'The president is in a meeting now.']),
  w('isogashii', 'いそがしい', '忙しい', 'busy', 'work', ['今日|きょう は 忙しい|いそがしい です 。', 'I’m busy today.']),
  w('hataraku', 'はたらく', '働く', 'to work', 'work', ['姉|あね は 銀行|ぎんこう で 働いて|はたらいて います 。', 'My older sister works at a bank.'], { note: 'Polite form: 働きます.' }),
];

export const SHOPPING_WORDS: readonly WordItem[] = [
  w('kaimono', 'かいもの', '買い物', 'shopping', 'shopping', ['週末|しゅうまつ に 買い物|かいもの を します 。', 'I go shopping at the weekend.']),
  w('okane', 'おかね', 'お金', 'money', 'shopping', ['お金|おかね が ありません 。', 'I have no money.']),
  w('ikura', 'いくら', '', 'how much?', 'shopping', ['これ は いくら です か 。', 'How much is this?']),
  w('yasui', 'やすい', '安い', 'cheap', 'shopping', ['この 店|みせ は 安い|やすい です 。', 'This shop is cheap.']),
  w('takai', 'たかい', '高い', 'expensive; tall, high', 'shopping', ['この 時計|とけい は 高い|たかい です 。', 'This watch is expensive.'], { note: '高い means both “expensive” and “tall/high”.' }),
  w('en', 'えん', '円', 'yen', 'shopping', ['五百円|ごひゃくえん です 。', 'It’s 500 yen.']),
  w('fuku', 'ふく', '服', 'clothes', 'shopping', ['新しい|あたらしい 服|ふく を 買いました|かいました 。', 'I bought new clothes.']),
  w('saifu', 'さいふ', '財布', 'wallet, purse', 'shopping', ['財布|さいふ を 忘れました|わすれました ！', 'I forgot my wallet!']),
  w('omiyage', 'おみやげ', 'お土産', 'souvenir', 'shopping', ['これ 、 京都|きょうと の お土産|おみやげ です 。', 'This is a souvenir from Kyoto.']),
  w('reji', 'レジ', '', 'checkout, cash register', 'shopping', ['レジ は あちら です 。', 'The checkout is over there.'], { loanword: true }),
  w('kudasai', 'ください', '', 'please give me', 'shopping', ['これ を ください 。', 'I’ll take this, please.']),
];

export const DAILY_WORDS: readonly WordItem[] = [
  w('okiru', 'おきる', '起きる', 'to get up, wake up', 'daily', ['毎朝|まいあさ 七時|しちじ に 起きます|おきます 。', 'I get up at seven every morning.'], { note: 'Polite form: 起きます.' }),
  w('neru', 'ねる', '寝る', 'to sleep, go to bed', 'daily', ['十一時|じゅういちじ に 寝ます|ねます 。', 'I go to bed at eleven.'], { note: 'Polite form: 寝ます.' }),
  w('taberu', 'たべる', '食べる', 'to eat', 'daily', ['朝ご飯|あさごはん を 食べます|たべます 。', 'I eat breakfast.'], { note: 'Polite form: 食べます.' }),
  w('nomu', 'のむ', '飲む', 'to drink', 'daily', ['水|みず を 飲みます|のみます 。', 'I drink water.'], { note: 'Polite form: 飲みます.' }),
  w('miru', 'みる', '見る', 'to see, watch', 'daily', ['テレビ を 見ます|みます 。', 'I watch TV.'], { note: 'Polite form: 見ます.' }),
  w('yomu', 'よむ', '読む', 'to read', 'daily', ['本|ほん を 読みます|よみます 。', 'I read a book.'], { note: 'Polite form: 読みます.' }),
  w('kaku', 'かく', '書く', 'to write', 'daily', ['手紙|てがみ を 書きます|かきます 。', 'I write a letter.'], { note: 'Polite form: 書きます.' }),
  w('kiku', 'きく', '聞く', 'to listen; to ask', 'daily', ['音楽|おんがく を 聞きます|ききます 。', 'I listen to music.'], { note: 'Polite form: 聞きます. Also means “to ask”.' }),
  w('kuru', 'くる', '来る', 'to come', 'daily', ['友達|ともだち が 家|いえ に 来ます|きます 。', 'A friend is coming to my house.'], { note: 'Irregular. Polite form: 来ます (きます).' }),
  w('kaeru', 'かえる', '帰る', 'to go home, return', 'daily', ['六時|ろくじ に 家|いえ へ 帰ります|かえります 。', 'I go home at six.'], { note: 'Polite form: 帰ります.' }),
  w('hanasu', 'はなす', '話す', 'to speak, talk', 'daily', ['友達|ともだち と 話します|はなします 。', 'I talk with my friend.'], { note: 'Polite form: 話します.' }),
  w('suru', 'する', '', 'to do', 'daily', ['宿題|しゅくだい を します 。', 'I do my homework.'], { note: 'Irregular. Polite form: します.' }),
  w('kau', 'かう', '買う', 'to buy', 'daily', ['パン を 買います|かいます 。', 'I buy bread.'], { note: 'Polite form: 買います.' }),
  w('matsu', 'まつ', '待つ', 'to wait', 'daily', ['ここ で 待って|まって ください 。', 'Please wait here.'], { note: 'Polite form: 待ちます.' }),
  w('asobu', 'あそぶ', '遊ぶ', 'to play, hang out', 'daily', ['公園|こうえん で 遊びます|あそびます 。', 'We play in the park.'], { note: 'Polite form: 遊びます.' }),
];

export const TIME_WORDS: readonly WordItem[] = [
  w('ima', 'いま', '今', 'now', 'time', ['今|いま 何時|なんじ です か 。', 'What time is it now?']),
  w('ashita', 'あした', '明日', 'tomorrow', 'time', ['明日|あした は 休み|やすみ です 。', 'Tomorrow is a day off.']),
  w('kinou', 'きのう', '昨日', 'yesterday', 'time', ['昨日|きのう は 雨|あめ でした 。', 'It rained yesterday.']),
  w('asa', 'あさ', '朝', 'morning', 'time', ['朝|あさ は コーヒー を 飲みます|のみます 。', 'I drink coffee in the morning.']),
  w('hiru', 'ひる', '昼', 'noon, daytime', 'time', ['昼|ひる に 会いましょう|あいましょう 。', 'Let’s meet at noon.']),
  w('yoru', 'よる', '夜', 'night, evening', 'time', ['夜|よる は 静か|しずか です 。', 'It’s quiet at night.']),
  w('mainichi', 'まいにち', '毎日', 'every day', 'time', ['毎日|まいにち 日本語|にほんご を 勉強|べんきょう します 。', 'I study Japanese every day.']),
  w('shuumatsu', 'しゅうまつ', '週末', 'weekend', 'time', ['週末|しゅうまつ は 何|なに を します か 。', 'What do you do at the weekend?']),
  w('jikan', 'じかん', '時間', 'time; hour(s)', 'time', ['時間|じかん が ありません 。', 'I don’t have time.']),
  w('kotoshi', 'ことし', '今年', 'this year', 'time', ['今年|ことし は 日本|にほん へ 行きます|いきます 。', 'I’m going to Japan this year.'], { note: 'A special reading: 今年 is ことし, not いまとし.' }),
  w('rainen', 'らいねん', '来年', 'next year', 'time'),
  w('getsuyoubi', 'げつようび', '月曜日', 'Monday', 'time', ['月曜日|げつようび は 忙しい|いそがしい です 。', 'Mondays are busy.']),
  w('nichiyoubi', 'にちようび', '日曜日', 'Sunday', 'time', ['日曜日|にちようび に 映画|えいが を 見ます|みます 。', 'I’ll watch a movie on Sunday.']),
  w('haru', 'はる', '春', 'spring', 'time', ['春|はる は 桜|さくら が きれい です 。', 'Cherry blossoms are beautiful in spring.']),
  w('natsu', 'なつ', '夏', 'summer', 'time', ['夏|なつ は 暑い|あつい です 。', 'Summer is hot.']),
  w('fuyu', 'ふゆ', '冬', 'winter', 'time', ['冬|ふゆ は 雪|ゆき が 降ります|ふります 。', 'It snows in winter.']),
  w('nanji', 'なんじ', '何時', 'what time', 'time', ['何時|なんじ に 起きます|おきます か 。', 'What time do you get up?']),
  w('kayoubi', 'かようび', '火曜日', 'Tuesday', 'time', ['火曜日|かようび に テスト が あります 。', 'There’s a test on Tuesday.']),
  w('suiyoubi', 'すいようび', '水曜日', 'Wednesday', 'time', ['水曜日|すいようび は 休み|やすみ です 。', 'Wednesday is my day off.']),
  w('mokuyoubi', 'もくようび', '木曜日', 'Thursday', 'time', ['木曜日|もくようび に 会いましょう|あいましょう 。', 'Let’s meet on Thursday.']),
  w('kinyoubi', 'きんようび', '金曜日', 'Friday', 'time', ['金曜日|きんようび の 夜|よる は 楽しい|たのしい です 。', 'Friday nights are fun.']),
  w('doyoubi', 'どようび', '土曜日', 'Saturday', 'time', ['土曜日|どようび に 買い物|かいもの を します 。', 'I go shopping on Saturday.']),
  w('fun', 'ふん', '分', 'minute(s)', 'time', ['五分|ごふん 待って|まって ください 。', 'Please wait five minutes.'], { note: 'The sound changes with the number: 一分 (いっぷん), 三分 (さんぷん), 五分 (ごふん).' }),
];

export const NATURE_WORDS_EXTRA: readonly WordItem[] = [
  w('ki', 'き', '木', 'tree', 'nature', ['大きい|おおきい 木|き です ね 。', 'What a big tree.']),
  w('mori', 'もり', '森', 'forest', 'nature', ['森|もり の 中|なか は 静か|しずか です 。', 'It’s quiet in the forest.']),
  w('taiyou', 'たいよう', '太陽', 'sun', 'nature', ['太陽|たいよう が 出ました|でました 。', 'The sun came out.']),
  w('shima', 'しま', '島', 'island', 'nature', ['日本|にほん は 島|しま の 国|くに です 。', 'Japan is a country of islands.']),
  w('ishi', 'いし', '石', 'stone', 'nature'),
  w('sakura', 'さくら', '桜', 'cherry blossom', 'nature', ['桜|さくら は 四月|しがつ に 咲きます|さきます 。', 'Cherry trees bloom in April.']),
];

export const WEATHER_WORDS: readonly WordItem[] = [
  w('tenki', 'てんき', '天気', 'weather', 'weather', ['今日|きょう は いい 天気|てんき です ね 。', 'Nice weather today, isn’t it?']),
  w('yuki', 'ゆき', '雪', 'snow', 'weather', ['雪|ゆき が 降って|ふって います 。', 'It’s snowing.']),
  w('hare', 'はれ', '晴れ', 'sunny, clear weather', 'weather', ['明日|あした は 晴れ|はれ です 。', 'It will be sunny tomorrow.']),
  w('kumori', 'くもり', '曇り', 'cloudy', 'weather', ['今日|きょう は 曇り|くもり です 。', 'It’s cloudy today.']),
  w('atsui', 'あつい', '暑い', 'hot (weather)', 'weather', ['今日|きょう は 暑い|あつい です ね 。', 'It’s hot today, isn’t it?'], { note: 'For hot things (a drink) use 熱い, also read あつい.' }),
  w('samui', 'さむい', '寒い', 'cold (weather)', 'weather', ['外|そと は 寒い|さむい です 。', 'It’s cold outside.']),
  w('atatakai', 'あたたかい', '暖かい', 'warm', 'weather', ['春|はる は 暖かい|あたたかい です 。', 'Spring is warm.']),
  w('suzushii', 'すずしい', '涼しい', 'cool, refreshing', 'weather', ['秋|あき は 涼しい|すずしい です 。', 'Autumn is cool.']),
  w('taifuu', 'たいふう', '台風', 'typhoon', 'weather', ['台風|たいふう が 来ます|きます 。', 'A typhoon is coming.']),
];

export const EMOTION_WORDS: readonly WordItem[] = [
  w('ureshii', 'うれしい', '', 'happy, glad', 'emotions', ['会えて|あえて うれしい です 。', 'I’m glad to see you.'], { note: 'Usually written in kana; 嬉しい also exists.' }),
  w('kanashii', 'かなしい', '悲しい', 'sad', 'emotions', ['悲しい|かなしい 映画|えいが でした 。', 'It was a sad movie.']),
  w('tanoshii', 'たのしい', '楽しい', 'fun, enjoyable', 'emotions', ['パーティー は 楽しかった|たのしかった です 。', 'The party was fun.']),
  w('kowai', 'こわい', '怖い', 'scary; scared', 'emotions', ['この 犬|いぬ は 怖い|こわい です 。', 'This dog is scary.']),
  w('genki', 'げんき', '元気', 'well, energetic', 'emotions', ['元気|げんき です か 。', 'Are you well?']),
  w('suki', 'すき', '好き', 'liked; to like', 'emotions', ['猫|ねこ が 好き|すき です 。', 'I like cats.'], { note: 'The thing you like takes が: 猫が好きです.' }),
  w('kirai', 'きらい', '嫌い', 'disliked; to dislike', 'emotions', ['野菜|やさい が 嫌い|きらい です 。', 'I don’t like vegetables.']),
  w('daisuki', 'だいすき', '大好き', 'to love, like very much', 'emotions', ['ラーメン が 大好き|だいすき です 。', 'I love ramen.']),
  w('omoshiroi', 'おもしろい', '面白い', 'interesting, funny', 'emotions', ['この 漫画|まんが は 面白い|おもしろい です 。', 'This manga is funny.']),
  w('sabishii', 'さびしい', '寂しい', 'lonely', 'emotions', ['一人|ひとり は 寂しい|さびしい です 。', 'Being alone is lonely.']),
  w('nemui', 'ねむい', '眠い', 'sleepy', 'emotions', ['今日|きょう は 眠い|ねむい です 。', 'I’m sleepy today.']),
  w('tsukareta', 'つかれた', '疲れた', 'tired (I’m tired)', 'emotions', ['ああ 、 疲れた|つかれた 。', 'Phew, I’m tired.'], { note: 'The past form of 疲れる (to get tired); Japanese says “I got tired” to mean “I’m tired”.' }),
];

export const HOBBY_WORDS: readonly WordItem[] = [
  w('ongaku', 'おんがく', '音楽', 'music', 'hobbies', ['音楽|おんがく を 聞きます|ききます 。', 'I listen to music.']),
  w('supootsu', 'スポーツ', '', 'sports', 'hobbies', ['どんな スポーツ が 好き|すき です か 。', 'What sports do you like?'], { loanword: true }),
  w('geemu', 'ゲーム', '', 'game, video game', 'hobbies', ['弟|おとうと は ゲーム が 大好き|だいすき です 。', 'My little brother loves video games.'], { loanword: true }),
  w('ryouri', 'りょうり', '料理', 'cooking; dish', 'hobbies', ['料理|りょうり が 上手|じょうず です ね 。', 'You’re good at cooking!']),
  w('dokusho', 'どくしょ', '読書', 'reading (books)', 'hobbies', ['趣味|しゅみ は 読書|どくしょ です 。', 'My hobby is reading.']),
  w('uta', 'うた', '歌', 'song', 'hobbies', ['この 歌|うた を 知って|しって います か 。', 'Do you know this song?']),
  w('e', 'え', '絵', 'picture, painting', 'hobbies', ['絵|え を 描きます|かきます 。', 'I draw pictures.']),
  w('shashin', 'しゃしん', '写真', 'photo', 'hobbies', ['写真|しゃしん を 撮りましょう|とりましょう 。', 'Let’s take a photo.']),
  w('dansu', 'ダンス', '', 'dance', 'hobbies', ['ダンス が 上手|じょうず です 。', 'You dance well.'], { loanword: true }),
  w('sanpo', 'さんぽ', '散歩', 'walk, stroll', 'hobbies', ['犬|いぬ と 散歩|さんぽ します 。', 'I take a walk with my dog.']),
  w('tsuri', 'つり', '釣り', 'fishing', 'hobbies'),
];

export const TECH_WORDS: readonly WordItem[] = [
  w('sumaho', 'スマホ', '', 'smartphone', 'technology', ['スマホ を 忘れました|わすれました 。', 'I forgot my phone.'], { loanword: true, note: 'Short for スマートフォン.' }),
  w('denwa', 'でんわ', '電話', 'telephone; phone call', 'technology', ['後|あと で 電話|でんわ します 。', 'I’ll call you later.']),
  w('intaanetto', 'インターネット', '', 'internet', 'technology', ['インターネット で 調べます|しらべます 。', 'I’ll look it up on the internet.'], { loanword: true }),
  w('meeru', 'メール', '', 'e-mail; message', 'technology', ['メール を 送りました|おくりました 。', 'I sent an e-mail.'], { loanword: true }),
  w('apuri', 'アプリ', '', 'app', 'technology', ['この アプリ は 便利|べんり です 。', 'This app is handy.'], { loanword: true }),
  w('denki', 'でんき', '電気', 'electricity; light', 'technology', ['電気|でんき を 消して|けして ください 。', 'Please turn off the light.']),
  w('pasuwaado', 'パスワード', '', 'password', 'technology', undefined, { loanword: true }),
  w('robotto', 'ロボット', '', 'robot', 'technology', undefined, { loanword: true }),
  w('kiiboodo', 'キーボード', '', 'keyboard', 'technology', undefined, { loanword: true }),
];

export const TRAVEL_WORDS: readonly WordItem[] = [
  w('kuukou', 'くうこう', '空港', 'airport', 'travel', ['空港|くうこう まで バス で 行きます|いきます 。', 'I’m going to the airport by bus.']),
  w('pasupooto', 'パスポート', '', 'passport', 'travel', ['パスポート を 見せて|みせて ください 。', 'Please show your passport.'], { loanword: true }),
  w('chizu', 'ちず', '地図', 'map', 'travel', ['地図|ちず を 見ましょう|みましょう 。', 'Let’s look at the map.']),
  w('nimotsu', 'にもつ', '荷物', 'luggage', 'travel', ['荷物|にもつ が 重い|おもい です 。', 'My luggage is heavy.']),
  w('kankou', 'かんこう', '観光', 'sightseeing', 'travel', ['京都|きょうと で 観光|かんこう します 。', 'I’ll go sightseeing in Kyoto.']),
  w('yoyaku', 'よやく', '予約', 'reservation, booking', 'travel', ['ホテル を 予約|よやく しました 。', 'I booked a hotel.']),
  w('nihon', 'にほん', '日本', 'Japan', 'travel', ['日本|にほん は きれい な 国|くに です 。', 'Japan is a beautiful country.']),
  w('igirisu', 'イギリス', '', 'the United Kingdom', 'travel', undefined, { loanword: true }),
  w('furansu', 'フランス', '', 'France', 'travel', undefined, { loanword: true }),
  w('chuugoku', 'ちゅうごく', '中国', 'China', 'travel', ['中国|ちゅうごく は 大きい|おおきい 国|くに です 。', 'China is a big country.']),
  w('kankoku', 'かんこく', '韓国', 'South Korea', 'travel'),
  w('nepaaru', 'ネパール', '', 'Nepal', 'travel', ['ネパール に は 高い|たかい 山|やま が あります 。', 'Nepal has high mountains.'], { loanword: true }),
  w('oosutoraria', 'オーストラリア', '', 'Australia', 'travel', undefined, { loanword: true }),
  w('iriguchi', 'いりぐち', '入口', 'entrance', 'travel', ['入口|いりぐち は あそこ です 。', 'The entrance is over there.']),
];

export const DESCRIBE_WORDS: readonly WordItem[] = [
  w('ookii', 'おおきい', '大きい', 'big', 'things', ['大きい|おおきい 犬|いぬ です ね 。', 'What a big dog.']),
  w('chiisai', 'ちいさい', '小さい', 'small', 'things', ['小さい|ちいさい 猫|ねこ が います 。', 'There is a small cat.']),
  w('naka', 'なか', '中', 'inside, middle', 'things', ['箱|はこ の 中|なか に 猫|ねこ が います 。', 'There is a cat in the box.']),
  w('shita', 'した', '下', 'below, under', 'things', ['机|つくえ の 下|した に かばん が あります 。', 'There is a bag under the desk.']),
  w('wakaru', 'わかる', '分かる', 'to understand', 'daily', ['日本語|にほんご が 少し|すこし 分かります|わかります 。', 'I understand a little Japanese.'], { note: 'Polite form: 分かります. Often written in kana: わかる.' }),
  w('nani', 'なに', '何', 'what', 'daily', ['これ は 何|なん です か 。', 'What is this?'], { note: 'Read なん before で, の, ど and counters (何ですか, 何時); なに elsewhere (何を, 何が).' }),
  w('hitori', 'ひとり', '一人', 'one person; alone', 'people', ['一人|ひとり で 行きます|いきます 。', 'I’ll go alone.']),
  w('futari', 'ふたり', '二人', 'two people', 'people', ['二人|ふたり で 映画|えいが を 見ました|みました 。', 'The two of us watched a movie.']),
  w('hi', 'ひ', '火', 'fire', 'nature', ['火|ひ に 気|き を つけて ください 。', 'Please be careful with fire.']),
  w('tsuchi', 'つち', '土', 'soil, earth', 'nature'),
];

export const BODY_WORDS: readonly WordItem[] = [
  w('me', 'め', '目', 'eye', 'body', ['猫|ねこ の 目|め は 大きい|おおきい です 。', 'The cat’s eyes are big.']),
  w('mimi', 'みみ', '耳', 'ear', 'body', ['うさぎ の 耳|みみ は 長い|ながい です 。', 'A rabbit’s ears are long.']),
  w('atama', 'あたま', '頭', 'head', 'body', ['頭|あたま が 痛い|いたい です 。', 'I have a headache.']),
  w('ashi', 'あし', '足', 'foot, leg', 'body', ['足|あし が 疲れました|つかれました 。', 'My legs are tired.']),
  w('kao', 'かお', '顔', 'face', 'body', ['顔|かお を 洗います|あらいます 。', 'I wash my face.']),
];

export const EXTRA_WORDS: readonly WordItem[] = [
  ...ANIMAL_WORDS_EXTRA,
  ...FOOD_WORDS_EXTRA,
  ...FAMILY_WORDS,
  ...PEOPLE_WORDS_EXTRA,
  ...GREETING_WORDS_EXTRA,
  ...NUMBER_WORDS,
  ...COLOR_WORDS,
  ...PLACE_WORDS_EXTRA,
  ...TRANSPORT_WORDS,
  ...SCHOOL_WORDS,
  ...WORK_WORDS,
  ...SHOPPING_WORDS,
  ...DAILY_WORDS,
  ...TIME_WORDS,
  ...NATURE_WORDS_EXTRA,
  ...WEATHER_WORDS,
  ...EMOTION_WORDS,
  ...HOBBY_WORDS,
  ...TECH_WORDS,
  ...TRAVEL_WORDS,
  ...BODY_WORDS,
  ...DESCRIBE_WORDS,
];
