/**
 * The pet's joke book: works offline, Japanese first (learner markup, so
 * kanji get furigana) with English underneath that also explains the pun.
 *
 * Japanese puns (dajare) are the classic: two words that sound alike. Many
 * jokes are about what the learner is studying (`topic`), and some about
 * particular characters (`chars`), which are preferred once those are learned.
 */

export type JokeTopic = 'any' | 'hiragana' | 'katakana' | 'kanji' | 'vocabulary' | 'grammar';

export interface Joke {
  id: string;
  topic: JokeTopic;
  /** Learner markup: tokens split by spaces, 漢字|かんじ for readings. */
  ja: string;
  en: string;
  /** Characters the joke is about (kana or kanji). */
  chars?: string;
}

export const JOKES: readonly Joke[] = [
  // ── Classic dajare (puns) ──────────────────────────────────────────────
  { id: 'futon', topic: 'any', ja: '布団|ふとん が 吹っ飛んだ|ふっとんだ ！', en: 'The futon flew away! (futon… futtonda!)' },
  { id: 'mikan', topic: 'any', ja: 'アルミ 缶|かん の 上|うえ に ある みかん 。', en: 'A mandarin on an aluminium can. (arumi kan… aru mikan!)' },
  { id: 'neko', topic: 'any', ja: '猫|ねこ が 寝転んだ|ねころんだ 。', en: 'The cat rolled over for a nap. (neko… nekoronda!)' },
  { id: 'naiyou', topic: 'any', ja: 'この ジョーク 、 内容|ないよう が ない よう 。', en: 'This joke seems to have no content. (naiyou ga nai you!)' },
  { id: 'ikura', topic: 'any', ja: 'イクラ は いくら ？', en: 'How much is the salmon roe? (ikura means both!)' },
  { id: 'denwa', topic: 'any', ja: '電話|でんわ に だれ も 出んわ|でんわ 。', en: 'Nobody answers the phone. (denwa… de nwa!)' },
  { id: 'kaeru', topic: 'any', ja: 'カエル が 帰る|かえる 。', en: 'The frog goes home. (kaeru = frog, kaeru = go home)' },
  { id: 'rakuda', topic: 'any', ja: 'ラクダ は 楽|らく だ 。', en: 'The camel has it easy. (rakuda… raku da!)' },
  { id: 'budou', topic: 'any', ja: 'ブドウ 一粒|ひとつぶ どう ？', en: 'How about one grape? (budou… tsubu dou?)' },
  { id: 'remon', topic: 'any', ja: 'レモン の 入れもん|いれもん 。', en: 'A container for lemons. (remon… iremon!)' },
  { id: 'nashi', topic: 'any', ja: 'その 梨|なし は なし ！', en: 'That pear? No way! (nashi = pear, nashi = none)' },
  { id: 'shika', topic: 'any', ja: 'ここ に は 鹿|しか しか いない 。', en: 'There are only deer here. (shika shika!)' },
  { id: 'suika', topic: 'any', ja: 'スイカ は 好いか|すいか ？', en: 'Do you like watermelon? (suika… suki ka?)' },
  { id: 'kouchou', topic: 'any', ja: '校長|こうちょう 先生|せんせい 、 絶好調|ぜっこうちょう ！', en: 'The head teacher is in top form! (kouchou… zekkouchou!)' },
  { id: 'panda', topic: 'any', ja: 'これ は パンダ の パン だ 。', en: 'This is the panda’s bread. (panda… pan da!)' },
  { id: 'dajare', topic: 'any', ja: 'ダジャレ を 言う|いう の は だれ じゃ ？', en: 'Who’s the one making puns? (dajare… dare ja?)' },
  { id: 'taiyou', topic: 'any', ja: '太陽|たいよう が 見たい|みたい よう 。', en: 'I’d like to see the sun. (taiyou… mitai you!)' },
  { id: 'toire', topic: 'any', ja: 'トイレ に 行っといれ|いっといれ ！', en: 'Go to the toilet! (toire… itto ire!)' },
  { id: 'soba', topic: 'any', ja: 'ずっと そば に いる よ 、 そば だけ に 。', en: 'I’ll always be by your side (soba)… like a noodle (soba)!' },
  { id: 'kumo', topic: 'any', ja: 'クモ が 雲|くも に のった 。', en: 'A spider rode a cloud. (kumo = spider, kumo = cloud)' },
  { id: 'hashi', topic: 'any', ja: '橋|はし の 端|はし で 箸|はし を 使う|つかう 。', en: 'Using chopsticks at the end of the bridge. (hashi, hashi, hashi!)' },
  { id: 'ame', topic: 'any', ja: '雨|あめ の 日|ひ に 飴|あめ を なめる 。', en: 'Licking a candy on a rainy day. (ame = rain, ame = candy)' },
  { id: 'kaki', topic: 'any', ja: '柿|かき を 食べ|たべ ながら 牡蠣|かき の 絵|え を 描きます|かきます 。', en: 'Eating a persimmon while drawing an oyster. (kaki, kaki, kaki!)' },
  { id: 'inu', topic: 'any', ja: '犬|いぬ が いぬ … どこ ？', en: 'The dog isn’t here… where is it? (inu = dog, inu = isn’t, in old dialect)' },
  { id: 'sanma', topic: 'any', ja: '秋|あき の サンマ は 3枚|さんまい 食べたい|たべたい 。', en: 'Autumn saury? I want three! (sanma… san mai!)' },
  { id: 'kotatsu', topic: 'any', ja: 'こたつ から 出られない|でられない 。 これ は もう 、 こたつ の わな 。', en: 'Can’t leave the kotatsu. It’s a trap!' },
  { id: 'okane', topic: 'any', ja: 'お金|かね が お家|おうち に かえって こ ない 。', en: 'My money never comes back home.' },
  { id: 'ika', topic: 'any', ja: 'イカ は いかが ？', en: 'Would you like some squid? (ika… ikaga?)' },
  { id: 'tako', topic: 'any', ja: 'タコ は 高すぎる|たかすぎる 。 タコ だけ に 、 高っこ|たかっこ ！', en: 'Octopus is too pricey. (tako… takakko!)' },
  { id: 'samui', topic: 'any', ja: 'いま の ダジャレ 、 さむい ？', en: 'Was that pun cold? (In Japanese a bad joke is “samui”: chilly!)' },
  { id: 'kinoko', topic: 'any', ja: 'きのこ は 木|き の 子|こ ？', en: 'Is a mushroom (kinoko) a tree’s child (ki no ko)?' },
  { id: 'ari', topic: 'any', ja: 'アリ が 10|とう ！', en: 'Ants: ten! (ari ga tou… arigatou, thank you!)' },
  { id: 'tora', topic: 'any', ja: 'トラ が トラック に のる 。', en: 'A tiger (tora) rides a truck (torakku).' },
  { id: 'onigiri', topic: 'any', ja: 'おにぎり を にぎり すぎて 、 おにぎり が おに に なった 。', en: 'I squeezed the rice ball so hard it turned into an ogre (oni)!' },
  { id: 'mochi', topic: 'any', ja: 'もち ろん 、 もち が 好き|すき 。', en: 'Of course (mochiron) I like mochi.' },
  { id: 'nemui', topic: 'any', ja: 'ねむい … ねこ は ねる こ 。', en: 'Sleepy… a cat (neko) is a child who sleeps (neru ko)!' },

  // ── Hiragana ───────────────────────────────────────────────────────────
  { id: 'nu-me', topic: 'hiragana', chars: 'ぬめ', ja: 'ぬ と め は ふたご 。 しっぽ が ある の が ぬ だよ ！', en: 'ぬ and め are twins. The one with a curly tail is ぬ!' },
  { id: 'ru-ro', topic: 'hiragana', chars: 'るろ', ja: 'る は しっぽ を まるめて ねてる 。 ろ は まだ おきてる 。', en: 'る curled its tail up to sleep. ろ is still awake.' },
  { id: 'sa-chi', topic: 'hiragana', chars: 'さち', ja: 'さ と ち は かがみ を 見てる|みてる みたい 。', en: 'さ and ち look like they’re staring into a mirror.' },
  { id: 'wa-re-ne', topic: 'hiragana', chars: 'われね', ja: 'わ 、 れ 、 ね は 三|さん 兄弟|きょうだい 。 しっぽ が ちがう よ 。', en: 'わ, れ and ね are three brothers. Tell them apart by their tails.' },
  { id: 'ha-wa', topic: 'hiragana', chars: 'は', ja: 'は は 「 わ 」 と 読む|よむ とき が ある 。 ずるい ！', en: 'は is sometimes read “wa”. How sneaky!' },
  { id: 'small-tsu', topic: 'hiragana', chars: 'つ', ja: 'ちいさい っ は 「 ちょっと まって ！ 」 の しるし 。', en: 'Small っ means “wait a beat!”' },
  { id: 'a-o', topic: 'hiragana', chars: 'あお', ja: 'あ と お 、 よく 見て|みて 。 お は てんてん が ついてる 。', en: 'Look closely at あ and お: お has an extra little dash.' },
  { id: 'i', topic: 'hiragana', chars: 'い', ja: 'い は 二人|ふたり で ならんで 、 いい 感じ|かんじ 。', en: 'い is two lines standing side by side. Looking good (ii)!' },
  { id: 'u', topic: 'hiragana', chars: 'う', ja: 'う は ぼうし を かぶった ひと 。 う ー ん 、 にあう ！', en: 'う is a person wearing a hat. Hmm (uun), it suits them!' },
  { id: 'ku', topic: 'hiragana', chars: 'く', ja: 'く は くちばし 。 く ー く ー と なく とり 。', en: 'く is a beak. A bird going “ku-ku”.' },
  { id: 'shi', topic: 'hiragana', chars: 'し', ja: 'し は つり ばり 。 なに が つれる かな ？', en: 'し is a fishing hook. What will we catch?' },
  { id: 'tsu', topic: 'hiragana', chars: 'つ', ja: 'つ は 大きな|おおきな なみ 。 サーフィン しよう ！', en: 'つ is a big wave. Let’s go surfing!' },
  { id: 'he', topic: 'hiragana', chars: 'へ', ja: 'へ は 山|やま 。 へ ー 、 ひらがな も カタカナ も 同じ|おなじ 形|かたち ！', en: 'へ is a mountain. Huh (hee)! It looks the same in hiragana and katakana!' },
  { id: 'no', topic: 'hiragana', chars: 'の', ja: 'の は いつも ぐるぐる 。 目|め が まわる の ！', en: 'の always goes round and round. It makes me dizzy!' },
  { id: 'mo', topic: 'hiragana', chars: 'も', ja: 'も は つりざお に さかな が 二ひき|にひき 。 も ー 、 たいりょう ！', en: 'も is a fishing hook with two fish. Moo… a huge catch!' },
  { id: 'n', topic: 'hiragana', chars: 'ん', ja: 'ん で はじまる ことば は ほとんど ない 。 しりとり で ん は まけ ！', en: 'Almost no words start with ん. Say it in shiritori and you lose!' },
  { id: 'ki-sa', topic: 'hiragana', chars: 'きさ', ja: 'き と さ 。 き は よこ ぼう が 二ほん|にほん 、 さ は 一ぽん|いっぽん 。', en: 'き has two crossbars, さ has one. Count them!' },
  { id: 'ta-na', topic: 'hiragana', chars: 'たな', ja: 'た と な 、 にてる けど 、 な は くるっと むすぶ 。', en: 'た and な look alike, but な ties a little knot.' },
  { id: 'dakuten', topic: 'hiragana', ja: 'てんてん を つける と 、 か が が に なる 。 が ー ん ！', en: 'Add two dots and か becomes が. Gaaan (shock)!' },
  { id: 'handakuten', topic: 'hiragana', ja: 'まる を つける と は が ぱ に なる 。 ぱ っ と へんしん ！', en: 'Add a circle and は becomes ぱ. Pa! Instant makeover!' },
  { id: 'shiritori', topic: 'hiragana', ja: 'しりとり しよう ！ ねこ … こたつ … つみき … き … きみ の 番|ばん ！', en: 'Let’s play shiritori! neko… kotatsu… tsumiki… your turn, “ki”!' },
  { id: 'yoon', topic: 'hiragana', ja: 'きゃ きゅ きょ 。 ちいさい や ゆ よ は 小さな|ちいさな お手伝いさん|おてつだいさん 。', en: 'kya kyu kyo: small ゃゅょ are tiny helpers.' },

  // ── Katakana ───────────────────────────────────────────────────────────
  { id: 'shi-tsu', topic: 'katakana', chars: 'シツ', ja: 'シ と ツ は いたずら っ子|こ 。 シ は 下|した から 、 ツ は 上|うえ から かく 。', en: 'シ and ツ are pranksters. シ’s strokes go up from the bottom; ツ’s come down from the top.' },
  { id: 'so-n', topic: 'katakana', chars: 'ソン', ja: 'ソ と ン も いたずら っ子|こ 。 四人|よにん そろう と 大変|たいへん ！', en: 'ソ and ン are pranksters too. When all four get together, watch out!' },
  { id: 'choon', topic: 'katakana', ja: 'コーヒー の 「 ー 」 は のばす ぼう 。 の ー ー ー ば ー ー す ！', en: 'The ー in コーヒー is a stretch bar. Streeetch!' },
  { id: 'katakana-loan', topic: 'katakana', ja: 'テレビ 、 パン 、 アイス 。 カタカナ は 外国|がいこく から の お客さん|おきゃくさん 。', en: 'TV, bread, ice cream: katakana words are guests from abroad.' },
  { id: 'ne-ko-ka', topic: 'katakana', chars: 'ネコ', ja: 'カタカナ で 書いた|かいた ネコ は 、 ちょっと クール 。', en: 'A cat written in katakana (ネコ) looks a bit cooler.' },
  { id: 'ka-ka', topic: 'katakana', chars: 'カ', ja: 'カ と か は そっくり 。 カタカナ は ちょっと カクカク 。', en: 'カ and か look alike. Katakana is just a bit more angular (kakukaku)!' },
  { id: 'ro-kuchi', topic: 'katakana', chars: 'ロ', ja: 'カタカナ の ロ と 漢字|かんじ の 口|くち 。 どっち が どっち ？', en: 'Katakana ロ and the kanji 口 (mouth): which is which?' },
  { id: 'ni-kanji', topic: 'katakana', chars: 'ニ', ja: 'カタカナ の ニ は 漢字|かんじ の 二|に と 同じ|おなじ 顔|かお 。', en: 'Katakana ニ has the same face as the kanji 二 (two).' },
  { id: 'ha-ha', topic: 'katakana', chars: 'ハ', ja: 'ハ ハ ハ ！ カタカナ で 笑う|わらう と 、 ハ が 三つ|みっつ 。', en: 'Ha ha ha! Laugh in katakana and you get three ハ.' },
  { id: 'menu', topic: 'katakana', ja: 'レストラン の メニュー は カタカナ だらけ 。 よめたら ごちそう ！', en: 'Restaurant menus are full of katakana. Read it, and dinner is yours!' },
  { id: 'v-sound', topic: 'katakana', ja: 'ヴ は う に てんてん 。 ヴ ィ ー ン ！', en: 'ヴ is ウ with two dots. Vroom!' },
  { id: 'aisu', topic: 'katakana', ja: 'アイス を 食べたら|たべたら 、 アイ ス ー ！', en: 'Eat ice cream and… ai suu, I love it!' },

  // ── Kanji ──────────────────────────────────────────────────────────────
  { id: 'ki-hayashi-mori', topic: 'kanji', chars: '木林森', ja: '木|き が 二本|にほん で 林|はやし 、 三本|さんぼん で 森|もり 。 四本|よんほん は … まだ ない ！', en: 'Two trees 木 make a grove 林, three make a forest 森. Four? Not yet!' },
  { id: 'hito', topic: 'kanji', chars: '人', ja: '人|ひと は 二人|ふたり が ささえ あって いる 形|かたち 。', en: '人 (person) is two people leaning on each other.' },
  { id: 'akarui', topic: 'kanji', chars: '日月明', ja: '日|ひ と 月|つき で 明るい|あかるい ！', en: 'Sun 日 + moon 月 = bright 明!' },
  { id: 'shina', topic: 'kanji', chars: '口品', ja: '口|くち が 三つ|みっつ で 品|しな 。 おしゃべり な 漢字|かんじ 。', en: 'Three mouths 口 make 品 (goods). What a chatty kanji!' },
  { id: 'otoko', topic: 'kanji', chars: '田力男', ja: '田|た に 力|ちから で 男|おとこ 。 たんぼ で がんばる 人|ひと 。', en: 'Field 田 + power 力 = man 男: someone working hard in the rice field.' },
  { id: 'yasumu', topic: 'kanji', chars: '休', ja: '休む|やすむ は 人|ひと が 木|き に もたれて いる 。 ぼく も 休みたい|やすみたい 。', en: '休 (rest) is a person leaning on a tree. I want a rest too.' },
  { id: 'ichi-ni-san', topic: 'kanji', chars: '一二三', ja: '一|いち 、 二|に 、 三|さん は かんたん 。 四|よん で 急|きゅう に むずかしく なる ！', en: '一, 二, 三 are easy. Then 四 suddenly gets hard!' },
  { id: 'yama', topic: 'kanji', chars: '山', ja: '山|やま は ほんとう に 山|やま の 形|かたち 。 よじのぼれ ！', en: '山 really looks like a mountain. Climb it!' },
  { id: 'kawa', topic: 'kanji', chars: '川', ja: '川|かわ は 三本|さんぼん の 水|みず の 線|せん 。 さらさら 。', en: '川 (river) is three lines of flowing water. Splash splash.' },
  { id: 'hi-ka', topic: 'kanji', chars: '火', ja: '火|ひ は あちち ！ さわら ない で ね 。', en: '火 (fire) is hot hot hot! Don’t touch.' },
  { id: 'me', topic: 'kanji', chars: '目', ja: '目|め は たて に した 目|め 。 じっと 見てる|みてる よ 。', en: '目 is an eye turned on its side. It’s watching you.' },
  { id: 'mimi', topic: 'kanji', chars: '耳', ja: '耳|みみ を すませて 。 漢字|かんじ の 声|こえ が きこえる ？', en: 'Listen carefully 耳. Can you hear the kanji talking?' },
  { id: 'hon', topic: 'kanji', chars: '本木', ja: '木|き の ねもと に しるし で 本|ほん 。 本|ほん は 木|き から できて いる ！', en: 'Mark the root of a tree 木 and you get 本 (book). Books come from trees!' },
  { id: 'onna-ko', topic: 'kanji', chars: '女子好', ja: '女|おんな と 子|こ で 好き|すき 。 だいすき ！', en: 'Woman 女 + child 子 = like 好. Love it!' },
  { id: 'kanji-count', topic: 'kanji', ja: '漢字|かんじ は 何千|なんぜん も ある 。 でも 一つ|ひとつ ずつ で 大丈夫|だいじょうぶ 。', en: 'There are thousands of kanji. One at a time is fine.' },
  { id: 'en', topic: 'kanji', chars: '円', ja: '円|えん は お金|かね 。 まるい から 円|えん ！', en: '円 (yen) is money. It’s round, like a circle (en)!' },

  // ── Words ──────────────────────────────────────────────────────────────
  { id: 'arigatou', topic: 'vocabulary', ja: 'ありがとう を 言う|いう と 、 みんな にこにこ 。', en: 'Say arigatou and everyone smiles.' },
  { id: 'konnichiwa', topic: 'vocabulary', ja: 'こんにちは の は は 「 わ 」 と 読む|よむ 。 こんにちわ じゃ ない よ ！', en: 'The は in こんにちは is read “wa”. Don’t write こんにちわ!' },
  { id: 'itadakimasu', topic: 'vocabulary', ja: 'いただきます ！ … あ 、 ぼく の おやつ が ない 。', en: 'Itadakimasu! …Wait, where’s my snack?' },
  { id: 'sumimasen', topic: 'vocabulary', ja: 'すみません は べんり 。 あやまる とき も 、 よぶ とき も 、 おれい も ！', en: 'Sumimasen does it all: sorry, excuse me, and thanks!' },
  { id: 'kawaii', topic: 'vocabulary', ja: 'かわいい って 言って|いって 。 … ぼく の こと ？', en: 'Say “kawaii”. …You mean me?' },
  { id: 'oishii', topic: 'vocabulary', ja: 'おいしい ！ この ことば は 何回|なんかい つかって も いい 。', en: 'Oishii! You can say this word as often as you like.' },
  { id: 'genki', topic: 'vocabulary', ja: 'げんき ？ ぼく は げんき 100|ひゃく パーセント ！', en: 'Genki? I’m one hundred percent genki!' },
  { id: 'onaka', topic: 'vocabulary', ja: 'おなか が すいた 。 おなか が 「 ぐ ー 」 と 日本語|にほんご で 言った|いった 。', en: 'I’m hungry. My tummy just said “guu” in Japanese.' },
  { id: 'hai-iie', topic: 'vocabulary', ja: 'はい と いいえ 。 ぼく は いつも おやつ に 「 はい 」 。', en: 'Hai and iie. For snacks, I always say hai.' },
  { id: 'otsukare', topic: 'vocabulary', ja: 'おつかれさま ！ がんばった あと の まほう の ことば 。', en: 'Otsukaresama! The magic words after hard work.' },

  // ── Grammar ────────────────────────────────────────────────────────────
  { id: 'desu', topic: 'grammar', ja: 'です を つける と 、 なんでも ていねい 。 ぼく は ペット です 。', en: 'Add です and anything sounds polite. I am a pet, desu.' },
  { id: 'masu', topic: 'grammar', ja: 'ねます 、 たべます 、 あそびます 。 ます が 多すぎます|おおすぎます 。', en: 'Sleep-masu, eat-masu, play-masu. Too many masu-masu.' },
  { id: 'ka-question', topic: 'grammar', ja: 'さいご に か を つける と しつもん に なる か ？ … なる 。', en: 'Does adding か at the end make a question? …It does.' },
  { id: 'wo', topic: 'grammar', ja: 'を は 「 お 」 と 読む|よむ 。 名前|なまえ に は 「 を 」 が いる の に ！', en: 'を is read “o”. It has a w in its name for nothing!' },
  { id: 'ne-yo', topic: 'grammar', ja: 'ね は 「 そう でしょ ？ 」 、 よ は 「 しってた ？ 」 。 いい よ ね ！', en: 'ね means “right?”, よ means “you know!” Nice, right? (ii yo ne!)' },
  { id: 'particle-ha', topic: 'grammar', ja: 'じょし の は は 「 わ 」 。 は は は ！ … いや 、 わ わ わ ？', en: 'The particle は is “wa”. Ha ha ha! …No wait, wa wa wa?' },
  { id: 'no-chain', topic: 'grammar', ja: 'ぼく の ともだち の ねこ の おもちゃ の … の が 止まらない|とまらない ！', en: 'My friend’s cat’s toy’s… the の won’t stop!' },
  { id: 'kudasai', topic: 'grammar', ja: 'おやつ を ください 。 もっと ください 。 ぜんぶ ください 。', en: 'Snack, please. More, please. All of them, please.' },
  { id: 'mashou', topic: 'grammar', ja: 'いっしょ に べんきょう し ましょう ！ そのあと あそび ましょう ！', en: 'Let’s study together! Then let’s play!' },
  { id: 'tai', topic: 'grammar', ja: 'たべ たい 、 ねたい 、 あそび たい 。 「 たい 」 が いっぱい 。', en: 'Want to eat, want to sleep, want to play: so many “tai”s.' },
];
