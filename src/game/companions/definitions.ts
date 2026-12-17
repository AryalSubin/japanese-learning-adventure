import type { CompanionDefinition, PetLine } from '../../types/game';

/**
 * Learning pets. Every pet is an original illustration with its own
 * silhouette (see PetArt), its own personality and its own way of reacting.
 *
 * Japanese lines are learner markup (spaces between words, `漢字|かな` for
 * furigana), kept to beginner level, and always paired with English.
 * Pets are optional and never gate learning; they unlock through learning
 * milestones (or coins earned by learning), never real money.
 */
export const STARTER_COMPANION_ID = 'companion-mochi';

const L = (ja: string, en: string, minFriendship?: number): PetLine => ({ ja, en, ...(minFriendship ? { minFriendship } : {}) });

export const COMPANIONS: readonly CompanionDefinition[] = [
  {
    id: STARTER_COMPANION_ID,
    name: 'Mochi',
    species: 'Shiba Inu',
    art: 'shiba',
    category: 'companion',
    rarity: 'common',
    personality: 'energetic',
    personalityNote: 'Loyal, bouncy and loud about every win.',
    challenge: 'meaning',
    description: 'A bouncy Shiba Inu who greets every lesson like a walk in the park. Your first study buddy.',
    unlocks: [{ type: 'starter' }],
    palette: { body: '#E39B4F', belly: '#FFF4E4', accent: '#C3352B', outline: '#3B2A1E' },
    lines: {
      greet: [L('わん ！ 今日|きょう も がんばろう ！', 'Woof! Let’s do our best today too!'), L('おかえり ！', 'Welcome back!'), L('さんぽ より べんきょう ！', 'Study before walkies!', 3)],
      correct: [L('やった ！', 'Yay!'), L('すごい ！', 'Amazing!'), L('わんわん ！ せいかい ！', 'Woof woof! Correct!')],
      incorrect: [L('だいじょうぶ ！', 'It’s okay!'), L('もう いっかい ！', 'One more time!')],
      encourage: [L('いっしょに がんばろう ！', 'Let’s keep going together!'), L('あと すこし ！', 'Almost there!')],
      levelUp: [L('レベル アップ ！ わーい ！', 'Level up! Hooray!')],
      idle: [L('しっぽ が うれしい ！', 'My tail is happy!'), L('つぎ は なに ？', 'What’s next?')],
      challengeIntro: [L('もんだい だ よ ！', 'Quiz time!')],
    },
    itemLines: {
      'kanji-犬': L('わん ！ 「 犬|いぬ 」 は ぼく だ よ ！', 'Woof! 犬 is me! You learned my kanji!'),
      'word-inu': L('いぬ ！ ぼく の こと ？', 'Dog! Is that about me?'),
      'word-sanpo': L('さんぽ ！？ いく いく ！', 'A walk!? Let’s go, let’s go!'),
    },
  },
  {
    id: 'companion-tama',
    name: 'Tama',
    species: 'House cat',
    art: 'cat',
    category: 'companion',
    rarity: 'uncommon',
    personality: 'sarcastic',
    personalityNote: 'Sleepy, dry and secretly very proud of you.',
    challenge: 'reading',
    description: 'A calico cat who acts unimpressed by everything. Get things right and she might admit it.',
    price: 500,
    unlocks: [{ type: 'shop' }],
    palette: { body: '#FFFDF6', belly: '#FFFFFF', accent: '#E39B4F', outline: '#3B312B' },
    lines: {
      greet: [L('にゃ 。 また きた の ？', 'Meow. You’re back?'), L('ねむい … でも いい よ 。', 'Sleepy… but fine.')],
      correct: [L('えっ 、 正解|せいかい ？ ちょっと やるじゃん 。', 'Huh, correct? Not bad at all.'), L('ふーん 。 わるく ない 。', 'Hmm. Not bad.'), L('まあ 、 とうぜん ね 。', 'Well, obviously.')],
      incorrect: [L('ふーん 。 まあ 、 いい けど 。', 'Hmm. Well, whatever.'), L('ちがう よ 。 もう いっかい 。', 'Nope. Once more.')],
      encourage: [L('… がんばって 。 ちょっと だけ ね 。', '…Do your best. Just a little.'), L('みてる から 。', 'I’m watching.', 3)],
      levelUp: [L('レベル アップ ？ ふーん 。 おめでとう 。', 'Level up? Hmph. Congrats.')],
      idle: [L('ねむい …', 'So sleepy…'), L('なでて も いい よ 。', 'You may pet me.', 2)],
      challengeIntro: [L('これ 、 よめる ？', 'Can you read this?')],
    },
    itemLines: {
      'kanji-猫': L('それ 、 わたし の 漢字|かんじ 。 ちゃんと おぼえて 。', 'That’s my kanji. Remember it properly.'),
      'word-neko': L('ねこ 。 つまり わたし 。', 'Cat. In other words: me.'),
    },
  },
  {
    id: 'companion-kitsu',
    name: 'Kitsu',
    species: 'Red fox',
    art: 'fox',
    category: 'companion',
    rarity: 'uncommon',
    personality: 'riddler',
    personalityNote: 'Clever and teasing; loves setting you little puzzles.',
    challenge: 'meaning',
    description: 'A clever fox who hides a question behind every bush. Joins learners who keep a week-long streak.',
    price: 400,
    unlocks: [{ type: 'achievement', achievementId: 'week-warrior' }, { type: 'shop' }],
    palette: { body: '#E8893E', belly: '#FFF2E0', accent: '#2A2622', outline: '#3B2418' },
    lines: {
      greet: [L('今日|きょう の 問題|もんだい ！', 'Today’s puzzle!'), L('また あった ね 。', 'We meet again.')],
      correct: [L('おお 、 するどい ！', 'Ooh, sharp!'), L('せいかい 。 さすが ！', 'Correct. As expected!')],
      incorrect: [L('ふふ 、 ひっかかった ね 。', 'Heh, you fell for it.'), L('よく みて 。', 'Look closely.')],
      encourage: [L('つぎ の なぞ は むずかしい よ 。', 'The next riddle is harder.')],
      levelUp: [L('レベル アップ 。 ふふ 、 いい ね 。', 'Level up. Heh, nice.')],
      idle: [L('なぞなぞ 、 すき ？', 'Do you like riddles?')],
      challengeIntro: [L('この ことば の いみ が わかる ？', 'Do you know what this word means?')],
    },
    itemLines: {
      'kanji-何': L('「 何|なに 」 ？ それ は ひみつ 。', '“What”? That’s a secret.'),
    },
  },
  {
    id: 'companion-usa',
    name: 'Usa',
    species: 'Moon rabbit',
    art: 'rabbit',
    category: 'companion',
    rarity: 'uncommon',
    personality: 'gentle',
    personalityNote: 'Soft-spoken and patient; loves neat handwriting.',
    challenge: 'reading',
    description: 'A gentle rabbit from the moon who loves tidy strokes. Joins you after your first writing practice.',
    price: 450,
    unlocks: [{ type: 'achievement', achievementId: 'writing-apprentice' }, { type: 'shop' }],
    palette: { body: '#F4EFF7', belly: '#FFFFFF', accent: '#B39BD0', outline: '#3A3142' },
    lines: {
      greet: [L('こんにちは 。 ゆっくり いこう ね 。', 'Hello. Let’s take it slowly.')],
      correct: [L('きれい ！', 'Lovely!'), L('よく できました 。', 'Well done.')],
      incorrect: [L('ゆっくり で いい よ 。', 'Slowly is fine.'), L('いっしょに みよう 。', 'Let’s look at it together.')],
      encourage: [L('ひとつ ずつ 。', 'One at a time.')],
      levelUp: [L('ぴょん ！ レベル アップ ！', 'Hop! Level up!')],
      idle: [L('つき が きれい …', 'The moon is beautiful…')],
      challengeIntro: [L('これ 、 よんで みて 。', 'Try reading this.')],
    },
    itemLines: {
      'kanji-月': L('月|つき ！ わたし の ふるさと 。', 'The moon! My home.'),
    },
  },
  {
    id: 'companion-ponta',
    name: 'Ponta',
    species: 'Tanuki',
    art: 'tanuki',
    category: 'companion',
    rarity: 'rare',
    personality: 'trickster',
    personalityNote: 'A mischievous shapeshifter who points out trick questions.',
    challenge: 'spot-trick',
    description: 'A jolly tanuki who drums his belly when you win. Joins explorers who learn half the basic hiragana.',
    price: 600,
    unlocks: [{ type: 'achievement', achievementId: 'kana-explorer' }, { type: 'shop' }],
    palette: { body: '#8E7056', belly: '#EBDCC3', accent: '#3E3229', outline: '#2E241C' },
    lines: {
      greet: [L('ぽんぽこ ！ いこう ！', 'Pon-poko! Let’s go!')],
      correct: [L('ぽん ！ せいかい ！', 'Pon! Correct!'), L('だまされなかった ね ！', 'You weren’t fooled!')],
      incorrect: [L('ひっかけ に きをつけて ！', 'Watch out for tricks!'), L('あはは 、 だまされた ！', 'Ha-ha, tricked you!')],
      encourage: [L('にてる もじ に ちゅうい ！', 'Careful with look-alike letters!')],
      levelUp: [L('ぽんぽこ ぽん ！ レベル アップ ！', 'Pon-poko-pon! Level up!')],
      idle: [L('はっぱ で へんしん …', 'Transforming with a leaf…')],
      challengeIntro: [L('どれ が ひっかけ ？', 'Which one is the trick?')],
    },
  },
  {
    id: 'companion-koi',
    name: 'Kohaku',
    species: 'Koi',
    art: 'koi',
    category: 'companion',
    rarity: 'epic',
    personality: 'calm',
    personalityNote: 'Unhurried and steady; values practice over speed.',
    challenge: 'reading',
    description: 'A koi who swam up a waterfall by patience alone. Appears to learners with a strong memory.',
    price: 900,
    unlocks: [{ type: 'achievement', achievementId: 'memory-master' }, { type: 'shop' }],
    palette: { body: '#F8F3EA', belly: '#FFFFFF', accent: '#E2683C', outline: '#3B2C26' },
    lines: {
      greet: [L('しずか な 水|みず です ね 。', 'The water is calm today.')],
      correct: [L('いい ながれ です 。', 'A good flow.'), L('みごと 。', 'Splendid.')],
      incorrect: [L('あせらず に 。', 'Don’t rush.'), L('こい も すべります 。', 'Even koi slip.')],
      encourage: [L('まいにち すこし ずつ 。', 'A little every day.')],
      levelUp: [L('たき を ひとつ のぼりました 。', 'We climbed one waterfall.')],
      idle: [L('…', '(swims in a slow circle)')],
      challengeIntro: [L('ゆっくり よんで ください 。', 'Please read it slowly.')],
    },
    itemLines: {
      'kanji-魚': L('魚|さかな … わたし の なかま です 。', 'Fish… my friends.'),
      'kanji-水': L('水|みず は わたし の いえ 。', 'Water is my home.'),
    },
  },
  {
    id: 'companion-ryu',
    name: 'Ryūta',
    species: 'Little dragon',
    art: 'dragon',
    category: 'companion',
    rarity: 'legendary',
    personality: 'competitive',
    personalityNote: 'Fiery and competitive; loves speed rounds.',
    challenge: 'speed',
    description: 'A young dragon who bonds only with Hiragana Heroes: learners who know all 46 basic characters.',
    unlocks: [{ type: 'achievement', achievementId: 'hiragana-hero' }],
    palette: { body: '#6FA88A', belly: '#F3E6C3', accent: '#C49A2C', outline: '#1F3A2E' },
    lines: {
      greet: [L('しょうぶ だ ！', 'Let’s compete!'), L('ヒーロー が きた ！', 'The hero is here!')],
      correct: [L('つよい ！', 'Strong!'), L('もっと はやく ！', 'Faster!')],
      incorrect: [L('まだ まだ ！', 'Not yet, not yet!'), L('つぎ は かつ ！', 'You’ll win the next one!')],
      encourage: [L('きろく を やぶれ ！', 'Break your record!')],
      levelUp: [L('ガオー ！ レベル アップ ！', 'Roar! Level up!')],
      idle: [L('ひ を ふく れんしゅう …', 'Practising breathing fire…')],
      challengeIntro: [L('はやく こたえて ！', 'Answer fast!')],
    },
    itemLines: {
      'kanji-火': L('火|ひ ！ ぼく の とくい ！', 'Fire! My speciality!'),
    },
  },
  {
    id: 'companion-fuyu',
    name: 'Fuyu',
    species: 'Penguin',
    art: 'penguin',
    category: 'companion',
    rarity: 'uncommon',
    personality: 'curious',
    personalityNote: 'Curious about the world; shares fun facts about words.',
    challenge: 'reading',
    description: 'A curious penguin who collects foreign words. Joins you when you finish the first katakana chapter.',
    unlocks: [{ type: 'achievement', achievementId: 'katakana-starter' }],
    palette: { body: '#2F3A4A', belly: '#FFFFFF', accent: '#F2A93B', outline: '#1A2029' },
    lines: {
      greet: [L('ペンギン の フユ です ！', 'I’m Fuyu the penguin!'), L('きょう は どこ へ いく ？', 'Where are we going today?')],
      correct: [L('なるほど ！', 'I see!'), L('いい ね ！', 'Nice!')],
      incorrect: [L('あれ ？ もう いちど 。', 'Huh? Once more.'), L('カタカナ は むずかしい ね 。', 'Katakana is tricky, isn’t it?')],
      encourage: [L('ペンギン は えいご でも ペンギン ！', '“Penguin” is a loanword from English too!')],
      levelUp: [L('すいすい ！ レベル アップ ！', 'Swish! Level up!')],
      idle: [L('さむい の が すき 。', 'I like the cold.')],
      challengeIntro: [L('この カタカナ 、 よめる ？', 'Can you read this katakana?')],
    },
  },
  {
    id: 'companion-hakase',
    name: 'Hakase',
    species: 'Owl',
    art: 'owl',
    category: 'companion',
    rarity: 'rare',
    personality: 'wise',
    personalityNote: 'A patient professor who gives kanji and grammar hints.',
    challenge: 'kanji-hint',
    description: 'A wise owl professor (はかせ means “doctor, professor”). Joins you after your first kanji pack.',
    unlocks: [{ type: 'achievement', achievementId: 'first-kanji-pack' }],
    palette: { body: '#9C7A5B', belly: '#F3E6CF', accent: '#C49A2C', outline: '#3B2A1E' },
    lines: {
      greet: [L('ほう 。 よく きました 。', 'Hoo. Good of you to come.')],
      correct: [L('ほう ！ その とおり 。', 'Hoo! Exactly so.'), L('よく できました 。', 'Well done.')],
      incorrect: [L('ぶぶん を みて ごらん 。', 'Look at the parts.'), L('ヒント を あげましょう 。', 'Let me give you a hint.')],
      encourage: [L('漢字|かんじ は ぶぶん の くみあわせ です 。', 'Kanji are combinations of parts.')],
      levelUp: [L('ほう 、 レベル アップ です な 。', 'Hoo, a level up, I see.')],
      idle: [L('ほう … ほう …', 'Hoo… hoo…')],
      challengeIntro: [L('この 漢字|かんじ の いみ は ？', 'What does this kanji mean?')],
    },
    itemLines: {
      'kanji-鳥': L('鳥|とり ！ わたし も です よ 。', 'Bird! That’s me too.'),
      'kanji-学': L('学|がく … まなぶ こと は たのしい 。', '学… learning is fun.'),
    },
  },
  {
    id: 'companion-pan',
    name: 'Pan',
    species: 'Panda',
    art: 'panda',
    category: 'companion',
    rarity: 'rare',
    personality: 'foodie',
    personalityNote: 'Always hungry; extra excited about food words.',
    challenge: 'meaning',
    description: 'A round panda who thinks every word is about food. Joins you when you learn 30 words.',
    unlocks: [{ type: 'achievement', achievementId: 'word-collector' }],
    palette: { body: '#FFFFFF', belly: '#FFFFFF', accent: '#2A2622', outline: '#2A2622' },
    lines: {
      greet: [L('おなか すいた …', 'I’m hungry…'), L('いっしょに たべよう … じゃなくて 、 べんきょう しよう ！', 'Let’s eat… I mean, let’s study!')],
      correct: [L('おいしい ！ … じゃなくて 、 せいかい ！', 'Delicious! …I mean, correct!'), L('いい ね ！', 'Nice!')],
      incorrect: [L('もぐもぐ … もう いっかい 。', 'Munch munch… once more.')],
      encourage: [L('ごはん の まえ に もう すこし ！', 'A little more before dinner!')],
      levelUp: [L('おいわい に ささ を たべよう ！', 'Let’s celebrate with bamboo!')],
      idle: [L('ささ 、 おいしい 。', 'Bamboo is tasty.')],
      challengeIntro: [L('これ 、 たべもの ？', 'Is this food?')],
    },
    itemLines: {
      'kanji-食': L('食べる|たべる ！ いちばん すき な 漢字|かんじ ！', 'Eat! My favourite kanji!'),
      'word-taberu': L('たべる ！ だいすき ！', 'To eat! I love it!'),
    },
  },
  {
    id: 'companion-yuzu',
    name: 'Yuzu',
    species: 'Capybara',
    art: 'capybara',
    category: 'companion',
    rarity: 'epic',
    personality: 'relaxed',
    personalityNote: 'Unshakably calm; makes mistakes feel like no big deal.',
    challenge: 'reading',
    description: 'A capybara with a yuzu fruit on its head, relaxing in a hot spring. Joins you after five conversations.',
    unlocks: [{ type: 'achievement', achievementId: 'conversation-five' }],
    palette: { body: '#A9784F', belly: '#C99A6E', accent: '#F2C230', outline: '#3B2A1E' },
    lines: {
      greet: [L('のんびり いこう 。', 'Let’s take it easy.'), L('おんせん 、 いい ね …', 'Hot springs are nice…')],
      correct: [L('いい ね 〜', 'Nice~'), L('さすが 〜', 'As expected~')],
      incorrect: [L('だいじょうぶ 、 だいじょうぶ 。', 'It’s fine, it’s fine.'), L('まあ 、 ゆっくり 。', 'Well, slowly.')],
      encourage: [L('あせらないで 。', 'Don’t rush.')],
      levelUp: [L('レベル アップ 〜 。 おめでとう 〜', 'Level up~ Congrats~')],
      idle: [L('ぽかぽか …', 'So warm…')],
      challengeIntro: [L('ゆっくり かんがえて ね 。', 'Think about it slowly.')],
    },
  },
];

export function getCompanion(id: string): CompanionDefinition | undefined {
  return COMPANIONS.find((c) => c.id === id);
}

/** Friendship levels grow with shared learning (never with spending). */
export const FRIENDSHIP_THRESHOLDS: readonly number[] = [0, 15, 45, 100, 180, 300];
export const FRIENDSHIP_TITLES = ['New friend', 'Buddy', 'Good friend', 'Close friend', 'Best friend', 'Soulmate'] as const;

export function friendshipLevel(affection: number): number {
  let level = 1;
  FRIENDSHIP_THRESHOLDS.forEach((t, i) => {
    if (affection >= t) level = i + 1;
  });
  return level;
}

export function friendshipProgress(affection: number): { level: number; title: string; current: number; next: number | null } {
  const level = friendshipLevel(affection);
  const next = FRIENDSHIP_THRESHOLDS[level] ?? null;
  return { level, title: FRIENDSHIP_TITLES[level - 1]!, current: affection, next };
}

/** Picks a line the pet can say at this friendship level. */
export function pickLine(lines: readonly PetLine[], friendship = 1, rng: () => number = Math.random): PetLine | undefined {
  const usable = lines.filter((l) => (l.minFriendship ?? 1) <= friendship);
  return usable[Math.floor(rng() * usable.length)];
}
