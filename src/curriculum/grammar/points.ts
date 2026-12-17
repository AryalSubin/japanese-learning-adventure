import type { GrammarPoint } from '../../types/exercise';
import { choiceEn, choiceJa, match, mistake, order } from '../exerciseBuilders';

/**
 * Beginner grammar, in the order a natural-method reader introduces it:
 * identify things → ask and deny → connect nouns → point at things → say
 * where things are → describe → act → go places → past → wants → requests.
 * All sentences are original; names are the recurring cast (ハナ, レン, ミカ, ソラ, 森先生).
 */
export const GRAMMAR_POINTS: readonly GrammarPoint[] = [
  {
    id: 'g-desu',
    title: 'A は B です — saying what something is',
    pattern: 'A は B です',
    summary: 'Your first sentence pattern: topic は, then what it is, then です.',
    explanation: [
      'The basic Japanese sentence puts the topic first, marks it with は, and ends with です: “As for A, (it) is B.”',
      'As a particle, は is pronounced “wa”, not “ha”. です makes the sentence polite, like “is / am / are”.',
      'There are no words for “a” or “the”, and nouns don’t change for plural: 学生 can be “a student” or “students”.',
      'さん after a name is polite (“Mr/Ms”). Never use it for yourself.',
    ],
    breakdown: {
      ja: '私|わたし は 学生|がくせい です 。',
      en: 'I am a student.',
      parts: [
        { jp: '私|わたし', role: 'I (topic)' },
        { jp: 'は', role: 'topic particle, read “wa”' },
        { jp: '学生|がくせい', role: 'student' },
        { jp: 'です', role: 'is / am (polite)' },
      ],
    },
    examples: [
      { ja: '私|わたし は ハナ です 。', en: 'I’m Hana.' },
      { ja: 'レン さん は 学生|がくせい です 。', en: 'Ren is a student.' },
      { ja: 'これ は 本|ほん です 。', en: 'This is a book.' },
      { ja: '今日|きょう は 月曜日|げつようび です 。', en: 'Today is Monday.' },
    ],
    tips: ['When the topic is obvious, Japanese drops it: 「学生です。」 alone means “I’m a student.”'],
    exercises: [
      choiceJa('g-desu-1', 'particle', 'Fill in the particle', { jp: 'ミカ ＿ 学生|がくせい です 。', en: 'Mika is a student.' }, [
        'は',
        ['を', 'を marks the object of an action verb (like “eat bread”), not a topic.'],
        ['の', 'の links two nouns: ミカの学生 would be “Mika’s student”.'],
        ['か', 'か makes questions and comes at the end of a sentence.'],
      ], 'は marks the topic: “As for Mika, (she) is a student.” It is read “wa”.'),
      choiceEn('g-desu-2', 'meaning', 'What does this mean?', { jp: 'ソラ さん は 先生|せんせい です 。' }, [
        'Sora is a teacher.',
        ['Sora is a student.', '先生 (せんせい) is “teacher”; “student” is 学生 (がくせい).'],
        ['I am Sora.', 'さん is never used about yourself, so this is about someone else.'],
        ['Is Sora a teacher?', 'A question would end with か.'],
      ], 'ソラさん (topic) は 先生 (teacher) です (is).'),
      order('g-desu-3', 'I am Mika.', ['私|わたし', 'は', 'ミカ', 'です', '。'], 'Topic first, は, then the noun, and です at the very end.'),
      mistake('g-desu-4', '私|わたし を ハナ です 。', 'を', ['は', 'に', 'で'], 'I’m Hana.', 'The topic takes は. を only marks the object of an action like 食べます (eat).'),
      choiceJa('g-desu-5', 'word', 'Fill in the missing word', { jp: 'これ は 本|ほん ＿ 。', en: 'This is a book.' }, [
        'です',
        ['ます', 'ます ends verbs (食べます). After a noun, use です.'],
        ['を', 'を is a particle and can’t end the sentence here.'],
        ['に', 'に marks places and times, not the end of a sentence.'],
      ], 'Nouns end a polite sentence with です.'),
      choiceJa('g-desu-6', 'reply', 'Choose the best reply', { jp: 'はじめまして 。 ハナ です 。', speaker: 'ハナ' }, [
        'はじめまして 。 レン です 。',
        ['いただきます 。', 'いただきます is said before eating.'],
        ['おやすみなさい 。', 'おやすみなさい means “good night”.'],
        ['ごちそうさま でした 。', 'ごちそうさまでした is said after eating.'],
      ], 'Answer はじめまして (nice to meet you) with your own name and です.'),
    ],
  },
  {
    id: 'g-ka',
    title: 'か and じゃないです — questions and “not”',
    pattern: '… です か / … じゃないです',
    summary: 'Turn any polite sentence into a question with か, and say “is not” with じゃないです.',
    explanation: [
      'Add か to the end of a polite sentence and it becomes a question. Your voice rises a little at the end.',
      'The negative of です is じゃないです (“is not”). In writing and formal speech you will also see ではありません.',
      'Answer with はい (yes) or いいえ (no). Note that Japanese answers agree with the question: to “Isn’t it a cat?”, はい means “Right, it isn’t.”',
      'Japanese rarely says “you”. Use the person’s name: 「レンさんは先生ですか。」 “Are you a teacher, Ren?”',
    ],
    breakdown: {
      ja: 'レン さん は 先生|せんせい です か 。',
      en: 'Ren, are you a teacher?',
      parts: [
        { jp: 'レン さん', role: 'Ren (topic, used instead of “you”)' },
        { jp: 'は', role: 'topic particle' },
        { jp: '先生|せんせい', role: 'teacher' },
        { jp: 'です', role: 'is' },
        { jp: 'か', role: 'question marker' },
      ],
    },
    examples: [
      { ja: 'これ は 水|みず です か 。', en: 'Is this water?' },
      { ja: 'はい 、 そう です 。', en: 'Yes, that’s right.' },
      { ja: 'いいえ 、 先生|せんせい じゃないです 。 学生|がくせい です 。', en: 'No, I’m not a teacher. I’m a student.' },
      { ja: '猫|ねこ じゃないです 。 犬|いぬ です 。', en: 'It’s not a cat. It’s a dog.' },
    ],
    exercises: [
      choiceJa('g-ka-1', 'word', 'Make it a question', { jp: 'ソラ さん は 学生|がくせい です ＿ 。', en: 'Is Sora a student?' }, [
        'か',
        ['を', 'を marks objects and never ends a sentence.'],
        ['に', 'に marks places and times.'],
        ['で', 'で marks where an action happens.'],
      ], 'か at the end turns a statement into a question.'),
      choiceJa('g-ka-2', 'reply', 'Hana is a student. How does she answer?', { jp: 'ハナ さん は 先生|せんせい です か 。', speaker: 'ミカ' }, [
        'いいえ 、 先生|せんせい じゃないです 。',
        ['はい 、 先生|せんせい じゃないです 。', 'はい (yes) and “not a teacher” contradict each other here.'],
        ['いいえ 、 先生|せんせい です 。', 'いいえ (no) followed by “I am a teacher” contradicts itself.'],
        ['はい 、 学生|がくせい です か 。', 'Answering with another question doesn’t answer.'],
      ], 'She isn’t a teacher, so: いいえ + 先生じゃないです.'),
      choiceEn('g-ka-3', 'meaning', 'What does this mean?', { jp: '猫|ねこ じゃないです 。 犬|いぬ です 。' }, [
        'It’s not a cat. It’s a dog.',
        ['It’s a cat, not a dog.', 'じゃないです goes with 猫, so the cat is the one denied.'],
        ['Is it a cat or a dog?', 'There is no か, so these are statements.'],
        ['I like cats and dogs.', 'There is no word for “like” (好き) here.'],
      ], 'じゃないです = is not; です = is.'),
      order('g-ka-4', 'Is this coffee?', ['これ', 'は', 'コーヒー', 'です', 'か', '。'], 'Statement order, then か at the end.'),
      mistake('g-ka-5', 'はい 、 学生|がくせい じゃないです 。', 'はい', ['いいえ', 'そう', 'あの'], 'No, I’m not a student. (answering “Are you a student?”)', 'Saying you are not a student answers the question with いいえ (no).'),
      match('g-ka-6', [
        ['そう です 。', 'That’s right.'],
        ['ちがいます 。', 'That’s wrong. / No.'],
        ['先生|せんせい です か 。', 'Are you a teacher?'],
        ['先生|せんせい じゃないです 。', 'I’m not a teacher.'],
      ]),
    ],
  },
  {
    id: 'g-no-mo',
    title: 'の and も — “’s” and “too”',
    pattern: 'A の B ・ A も',
    summary: 'Link nouns with の (my book, a Japanese car), and say “also” with も.',
    explanation: [
      'A の B makes A describe B: 私の本 “my book”, 先生の犬 “the teacher’s dog”, 日本の車 “a Japanese car”.',
      'も means “also / too”. It takes the place of は: 「私も学生です。」 “I’m a student too.” Never put は and も together.',
      'の can also stand for a thing: 「これは私のです。」 “This is mine.”',
    ],
    breakdown: {
      ja: 'これ は 私|わたし の 本|ほん です 。',
      en: 'This is my book.',
      parts: [
        { jp: 'これ', role: 'this' },
        { jp: 'は', role: 'topic' },
        { jp: '私|わたし の', role: 'my (I + の)' },
        { jp: '本|ほん', role: 'book' },
        { jp: 'です', role: 'is' },
      ],
    },
    examples: [
      { ja: 'ハナ さん の 猫|ねこ は かわいい です 。', en: 'Hana’s cat is cute.' },
      { ja: '私|わたし も 学生|がくせい です 。', en: 'I’m a student too.' },
      { ja: 'レン さん も 日本人|にほんじん です か 。', en: 'Is Ren Japanese too?' },
      { ja: 'この かさ は 私|わたし の です 。', en: 'This umbrella is mine.' },
    ],
    exercises: [
      choiceJa('g-no-mo-1', 'particle', 'Fill in the particle', { jp: 'これ は ミカ さん ＿ かばん です 。', en: 'This is Mika’s bag.' }, [
        'の',
        ['も', 'も means “too”; it can’t link Mika to the bag.'],
        ['は', 'A sentence normally has one topic は; this one already has これは.'],
        ['を', 'を marks the object of a verb.'],
      ], 'ミカさんの = Mika’s.'),
      choiceJa('g-no-mo-2', 'particle', 'Fill in the particle', { jp: 'ハナ さん は 学生|がくせい です 。 ソラ さん ＿ 学生|がくせい です 。', en: 'Hana is a student. Sora is a student too.' }, [
        'も',
        ['は', 'は is grammatical but loses the meaning “too”.'],
        ['の', 'ソラさんの学生 would mean “Sora’s student”.'],
        ['を', 'を marks objects of action verbs.'],
      ], 'も replaces は to add “too”.'),
      choiceEn('g-no-mo-3', 'meaning', 'What does this mean?', { jp: '先生|せんせい の 犬|いぬ です 。' }, [
        'It’s the teacher’s dog.',
        ['The teacher is a dog.', 'That would be 先生は犬です.'],
        ['It’s the dog’s teacher.', 'The word before の owns the word after it.'],
        ['The teacher has no dog.', 'There is no negative here.'],
      ], 'A の B: the teacher’s dog.'),
      order('g-no-mo-4', 'My friend is Japanese too.', ['私|わたし', 'の', '友達|ともだち', 'も', '日本人|にほんじん', 'です', '。'], '私の友達 (my friend) is the topic; も (too) replaces は.'),
      mistake('g-no-mo-5', '私|わたし の 学生|がくせい です 。', 'の', ['も', 'を', 'に'], 'I’m a student too.', '私の学生です means “It’s my student.” “Me too” needs も.'),
      choiceJa('g-no-mo-6', 'continue', 'Sora is also a student. What does he say?', { jp: '私|わたし は 学生|がくせい です 。', speaker: 'ハナ' }, [
        'ぼく も 学生|がくせい です 。',
        ['ぼく の 学生|がくせい です 。', 'That means “It’s my student.”'],
        ['ぼく は も 学生|がくせい です 。', 'は and も never go together.'],
        ['ぼく を 学生|がくせい です 。', 'を doesn’t mark a topic.'],
      ], 'ぼく (I, casual for boys and men) + も (too).'),
    ],
  },
  {
    id: 'g-kore',
    title: 'これ・それ・あれ — this, that, that over there',
    pattern: 'これ / この + noun / 何',
    summary: 'Point at things near you, near the listener, or far from both, and ask “what?”.',
    explanation: [
      'これ = this (near me). それ = that (near you). あれ = that over there (far from both of us). どれ = which one?',
      'Directly before a noun, use この, その, あの, どの: この本 (this book), あの人 (that person).',
      '何 means “what”. Before です it is read なん: 「それは何ですか。」 “What is that?”',
      'だれ means “who”: 「あの人はだれですか。」',
    ],
    breakdown: {
      ja: 'それ は 何|なん です か 。',
      en: 'What is that?',
      parts: [
        { jp: 'それ', role: 'that (near you)' },
        { jp: 'は', role: 'topic' },
        { jp: '何|なん', role: 'what (なん before です)' },
        { jp: 'です か', role: 'is…?' },
      ],
    },
    examples: [
      { ja: 'これ は おにぎり です 。', en: 'This is a rice ball.' },
      { ja: 'あの 人|ひと は だれ です か 。', en: 'Who is that person over there?' },
      { ja: 'この かばん は 私|わたし の です 。', en: 'This bag is mine.' },
      { ja: 'どれ が ミカ さん の です か 。', en: 'Which one is yours, Mika?' },
    ],
    exercises: [
      choiceJa('g-kore-1', 'word', 'Fill in the missing word', { jp: '＿ 本|ほん は おもしろい です 。', en: 'This book is interesting.' }, [
        'この',
        ['これ', 'これ stands alone; before a noun use この.'],
        ['ここ', 'ここ means “here”, a place.'],
        ['どの', 'どの means “which”.'],
      ], 'この + noun: この本.'),
      choiceEn('g-kore-2', 'meaning', 'What does this mean?', { jp: 'あれ は 何|なん です か 。' }, [
        'What is that over there?',
        ['What is this?', '“This” is これ.'],
        ['Where is that?', '“Where” is どこ.'],
        ['Who is that?', '“Who” is だれ.'],
      ], 'あれ = that over there; 何 = what.'),
      choiceJa('g-kore-3', 'reply', 'Mika is holding a cup of tea. Answer her.', { jp: 'これ は 何|なん です か 。', speaker: 'ミカ' }, [
        'それ は お茶|おちゃ です 。',
        ['これ は お茶|おちゃ です 。', 'The tea is near Mika, not you, so from your side it is それ.'],
        ['何|なん は お茶|おちゃ です 。', '何 is the question word; it doesn’t appear in the answer.'],
        ['お茶|おちゃ は 何|なん です か 。', 'That asks “What is tea?” instead of answering.'],
      ], 'Something near the listener is それ.'),
      order('g-kore-4', 'Who is that person?', ['あの', '人|ひと', 'は', 'だれ', 'です', 'か', '。'], 'あの + noun, then は, then the question word.'),
      mistake('g-kore-5', 'これ 本|ほん は 私|わたし の です 。', 'これ', ['この', 'それ', 'ここ'], 'This book is mine.', 'Before a noun, これ becomes この.'),
      match('g-kore-6', [
        ['これ', 'this (near me)'],
        ['それ', 'that (near you)'],
        ['あれ', 'that over there'],
        ['どれ', 'which one'],
      ]),
    ],
  },
  {
    id: 'g-imasu',
    title: 'います・あります — there is',
    pattern: 'place に thing が あります / います',
    summary: 'Say where people, animals and things are. Living things use います; objects use あります.',
    explanation: [
      'います is for things that move by themselves: people and animals. あります is for objects, plants and events.',
      'The place takes に, and the thing that exists takes が: 「公園に犬がいます。」 “There’s a dog in the park.”',
      'Negatives: いません, ありません. Questions: 「猫はどこにいますか。」 “Where is the cat?”',
      'Position words use の: 机の上 (on the desk), 箱の中 (in the box), 木の下 (under the tree).',
    ],
    breakdown: {
      ja: '公園|こうえん に 犬|いぬ が います 。',
      en: 'There is a dog in the park.',
      parts: [
        { jp: '公園|こうえん に', role: 'in the park (place + に)' },
        { jp: '犬|いぬ が', role: 'a dog (subject + が)' },
        { jp: 'います', role: 'there is (living thing)' },
      ],
    },
    examples: [
      { ja: '机|つくえ の 上|うえ に 本|ほん が あります 。', en: 'There’s a book on the desk.' },
      { ja: '猫|ねこ は どこ に います か 。', en: 'Where is the cat?' },
      { ja: '家|いえ に テレビ が ありません 。', en: 'There’s no TV at home.' },
      { ja: '木|き の 下|した に 鳥|とり が います 。', en: 'There’s a bird under the tree.' },
    ],
    exercises: [
      choiceJa('g-imasu-1', 'word', 'Fill in the missing word', { jp: '部屋|へや に 猫|ねこ が ＿ 。', en: 'There’s a cat in the room.' }, [
        'います',
        ['あります', 'あります is for objects and plants; a cat is alive.'],
        ['です', 'です doesn’t say that something exists somewhere.'],
        ['します', 'します means “do”.'],
      ], 'Animals and people: います.'),
      choiceJa('g-imasu-2', 'word', 'Fill in the missing word', { jp: 'かばん の 中|なか に 本|ほん が ＿ 。', en: 'There’s a book in the bag.' }, [
        'あります',
        ['います', 'います is for living things.'],
        ['です', 'です doesn’t express existence here.'],
        ['ます', 'ます alone isn’t a word.'],
      ], 'Objects: あります.'),
      choiceJa('g-imasu-3', 'particle', 'Fill in the particle', { jp: '公園|こうえん ＿ 子ども|こども が います 。', en: 'There are children in the park.' }, [
        'に',
        ['で', 'で marks where an action happens (公園で遊びます). Simply “being” somewhere uses に.'],
        ['を', 'を marks objects of action verbs.'],
        ['の', '公園の子ども would be “the park’s children”.'],
      ], 'The place where something exists takes に.'),
      choiceEn('g-imasu-4', 'meaning', 'What does this mean?', { jp: '木|き の 下|した に 鳥|とり が います 。' }, [
        'There is a bird under the tree.',
        ['There is a tree under the bird.', '木の下 = under the tree: the bird is the one there.'],
        ['The bird is in the tree.', '下 is “under”; “in/on” would be 中/上.'],
        ['There is no bird under the tree.', 'That would be いません.'],
      ], '木の下に = under the tree; 鳥がいます = there is a bird.'),
      mistake('g-imasu-5', '駅|えき に ハナ さん が あります 。', 'あります', ['います', 'です', 'ありません'], 'Hana is at the station.', 'People use います, not あります.'),
      choiceJa('g-imasu-6', 'reply', 'Answer Ren politely', { jp: 'トイレ は どこ に あります か 。', speaker: 'レン' }, [
        'あそこ に あります よ 。',
        ['あそこ に います よ 。', 'A toilet isn’t alive, so it takes あります.'],
        ['トイレ が あります か 。', 'That repeats a question instead of answering.'],
        ['はい 、 トイレ です 。', 'A “where” question can’t be answered with “yes”.'],
      ], 'あそこ = over there; あります for a place or object.'),
    ],
  },
  {
    id: 'g-ga',
    title: 'は and が — topic and subject',
    pattern: 'だれ が … ・ A は …',
    summary: 'は sets the topic; が points at who or what, especially new information and question words.',
    explanation: [
      'は means “as for…”: it sets the topic, something already known or being contrasted.',
      'が marks the subject when it is new information or the focus: 「ソラさんが来ました。」 “Sora came (it was Sora).”',
      'Question words (だれ, 何, どれ) always take が, never は: 「だれが来ましたか。」',
      'が also appears with あります/います, 好き, ほしい and things happening: 「雨が降っています。」 “It’s raining.”',
    ],
    breakdown: {
      ja: 'だれ が 来ました|きました か 。',
      en: 'Who came?',
      parts: [
        { jp: 'だれ', role: 'who' },
        { jp: 'が', role: 'subject (question words take が)' },
        { jp: '来ました|きました', role: 'came' },
        { jp: 'か', role: 'question' },
      ],
    },
    examples: [
      { ja: 'ソラ さん が 来ました|きました 。', en: 'Sora came.', note: 'New information → が.' },
      { ja: 'ソラ さん は 学生|がくせい です 。', en: 'Sora is a student.', note: 'Talking about Sora → は.' },
      { ja: '雨|あめ が 降って|ふって います 。', en: 'It’s raining.' },
    ],
    exercises: [
      choiceJa('g-ga-1', 'particle', 'Fill in the particle', { jp: 'だれ ＿ ケーキ を 食べました|たべました か 。', en: 'Who ate the cake?' }, [
        'が',
        ['は', 'Question words like だれ never take は.'],
        ['を', 'The cake already has を; だれ is who did the eating.'],
        ['に', 'に marks places, times and recipients.'],
      ], 'Question word + が.'),
      choiceJa('g-ga-2', 'reply', 'Answer Mika', { jp: 'だれ が 先生|せんせい です か 。', speaker: 'ミカ' }, [
        '森|もり さん が 先生|せんせい です 。',
        ['森|もり さん は 先生|せんせい です か 。', 'That asks a question back.'],
        ['森|もり さん を 先生|せんせい です 。', 'を doesn’t mark who someone is.'],
        ['はい 、 先生|せんせい です 。', '“Who” can’t be answered with yes.'],
      ], 'The answer to a だれが question keeps が on the new information.'),
      choiceEn('g-ga-3', 'meaning', 'What does this mean?', { jp: '雨|あめ が 降って|ふって います 。' }, [
        'It’s raining.',
        ['It rained yesterday.', 'There is no past tense or “yesterday” here.'],
        ['The rain stopped.', '降っています means it is falling now.'],
        ['I like rain.', 'There is no 好き here.'],
      ], '雨が降っています = rain is falling.'),
      mistake('g-ga-4', 'だれ は 来ました|きました か 。', 'は', ['が', 'を', 'で'], 'Who came?', 'Question words take が.'),
    ],
  },
  {
    id: 'g-adj',
    title: 'Adjectives — い and な',
    pattern: '大きい 犬 ・ きれい な 花',
    summary: 'Describe things with い-adjectives and な-adjectives, and say “not”.',
    explanation: [
      'い-adjectives end in い: 大きい (big), 高い (expensive, tall), おいしい (tasty). Put them straight before a noun: 大きい犬.',
      'To say “not”, change the last い to くない: 大きくないです. The odd one: いい (good) → よくないです.',
      'な-adjectives need な before a noun: きれいな花 (a pretty flower), 静かな町 (a quiet town). Their negative is じゃないです.',
      'Watch out: きれい and 嫌い (きらい) end in い but are な-adjectives.',
    ],
    breakdown: {
      ja: '静か|しずか な 公園|こうえん です ね 。',
      en: 'What a quiet park.',
      parts: [
        { jp: '静か|しずか な', role: 'quiet (な-adjective + な)' },
        { jp: '公園|こうえん', role: 'park' },
        { jp: 'です', role: 'is' },
        { jp: 'ね', role: '…isn’t it? (shared feeling)' },
      ],
    },
    examples: [
      { ja: 'この ラーメン は おいしい です 。', en: 'This ramen is delicious.' },
      { ja: '大きい|おおきい 犬|いぬ が います 。', en: 'There’s a big dog.' },
      { ja: '今日|きょう は 寒くない|さむくない です 。', en: 'It isn’t cold today.' },
      { ja: 'ミカ さん の 部屋|へや は きれい じゃないです 。', en: 'Mika’s room isn’t tidy.' },
    ],
    exercises: [
      choiceJa('g-adj-1', 'word', 'Fill in the missing word', { jp: '＿ 花|はな です ね 。', en: 'What a pretty flower.' }, [
        'きれいな',
        ['きれい', 'Before a noun, a な-adjective needs な.'],
        ['きれいい', 'きれい is a な-adjective; there is no extra い.'],
        ['きれく', 'Only い-adjectives change to く.'],
      ], 'きれい is a な-adjective: きれいな花.'),
      choiceJa('g-adj-2', 'word', 'Fill in the missing word', { jp: 'この コーヒー は ＿ です 。', en: 'This coffee isn’t hot.' }, [
        'あつくない',
        ['あつい じゃない', 'い-adjectives don’t use じゃない.'],
        ['あついない', 'Change the final い to くない.'],
        ['あつく', 'あつく alone needs ない to mean “not hot”.'],
      ], 'あつい → あつくない.'),
      choiceEn('g-adj-3', 'meaning', 'What does this mean?', { jp: '今日|きょう は 暑い|あつい です ね 。' }, [
        'It’s hot today, isn’t it?',
        ['It’s cold today.', '“Cold (weather)” is 寒い (さむい).'],
        ['Today isn’t hot.', 'That would be 暑くないです.'],
        ['Is it hot today?', 'A question would end with か; ね seeks agreement.'],
      ], '暑い = hot (weather); ね = isn’t it?'),
      order('g-adj-4', 'It’s a quiet town.', ['静か|しずか', 'な', '町|まち', 'です', '。'], 'な-adjective + な + noun.'),
      mistake('g-adj-5', 'きれい 花|はな です ね 。', 'きれい', ['きれいな', 'きれく', 'きれいい'], 'What a pretty flower.', 'A な-adjective needs な before a noun.'),
      match('g-adj-6', [
        ['おいしい', 'delicious'],
        ['高い|たかい', 'expensive; tall'],
        ['静か|しずか', 'quiet'],
        ['元気|げんき', 'healthy, lively'],
      ]),
    ],
  },
  {
    id: 'g-wo',
    title: 'を and ます verbs — doing things',
    pattern: 'thing を verb-ます',
    summary: 'Say what you do (and will do) with polite verbs, and mark the object with を.',
    explanation: [
      'Polite verbs end in ます: 食べます (eat), 飲みます (drink), 見ます (watch, see), 買います (buy), します (do).',
      'The ます form covers habits and the future: 食べます = “I eat” or “I will eat”. The time word tells you which.',
      'The negative is ません: 飲みません (don’t drink / won’t drink).',
      'を (read “o”) marks the thing the action is done to: パンを食べます. The verb comes last.',
    ],
    breakdown: {
      ja: '私|わたし は 毎朝|まいあさ パン を 食べます|たべます 。',
      en: 'I eat bread every morning.',
      parts: [
        { jp: '私|わたし は', role: 'I (topic)' },
        { jp: '毎朝|まいあさ', role: 'every morning' },
        { jp: 'パン を', role: 'bread (object + を)' },
        { jp: '食べます|たべます', role: 'eat (polite)' },
      ],
    },
    examples: [
      { ja: 'ソラ さん は コーヒー を 飲みません|のみません 。', en: 'Sora doesn’t drink coffee.' },
      { ja: '明日|あした 映画|えいが を 見ます|みます 。', en: 'I’ll watch a movie tomorrow.' },
      { ja: '何|なに を 買います|かいます か 。', en: 'What will you buy?' },
    ],
    exercises: [
      choiceJa('g-wo-1', 'particle', 'Fill in the particle', { jp: 'ハナ さん は りんご ＿ 食べます|たべます 。', en: 'Hana eats apples.' }, [
        'を',
        ['に', 'に marks destinations and times.'],
        ['の', 'の links two nouns.'],
        ['で', 'で marks where or how an action happens.'],
      ], 'The thing eaten takes を.'),
      choiceJa('g-wo-2', 'word', 'Fill in the missing word', { jp: 'ぼく は お酒|おさけ を ＿ 。', en: 'I don’t drink alcohol.' }, [
        '飲みません|のみません',
        ['飲みます|のみます', 'That means “I drink”.'],
        ['飲む|のむ です', 'です doesn’t follow a verb like this.'],
        ['飲みましょう|のみましょう', 'That means “Let’s drink”.'],
      ], 'Negative polite verb: ません.'),
      choiceEn('g-wo-3', 'meaning', 'What does this mean?', { jp: '明日|あした テニス を します 。' }, [
        'I’ll play tennis tomorrow.',
        ['I played tennis yesterday.', '明日 is tomorrow, and します is not past.'],
        ['I don’t play tennis.', 'That would be しません.'],
        ['Let’s play tennis tomorrow.', 'That would be しましょう.'],
      ], 'Time word + ます form = future.'),
      order('g-wo-4', 'I watch TV every day.', ['毎日|まいにち', 'テレビ', 'を', '見ます|みます', '。'], 'Time, object + を, verb last.', [[1, 2, 0, 3, 4]]),
      mistake('g-wo-5', 'ミカ さん は 本|ほん に 読みます|よみます 。', 'に', ['を', 'が', 'で'], 'Mika reads books.', 'What you read is the object: 本を読みます.'),
      choiceJa('g-wo-6', 'reply', 'Answer Ren', { jp: '週末|しゅうまつ 、 何|なに を します か 。', speaker: 'レン' }, [
        '映画|えいが を 見ます|みます 。',
        ['映画|えいが です か 。', 'That asks a question back.'],
        ['はい 、 します 。', 'A “what” question isn’t answered with yes.'],
        ['何|なに も 見ます|みます 。', '何も only works with a negative: 何も見ません (I watch nothing).'],
      ], 'Answer “what” with the thing + を + verb.'),
    ],
  },
  {
    id: 'g-de-ni',
    title: 'で・に・へ — where, how and when',
    pattern: 'place で / place に・へ 行きます / time に',
    summary: 'Say where an action happens (で), how you travel (で), where you go (に/へ) and at what time (に).',
    explanation: [
      'に or へ marks a destination: 学校に行きます / 学校へ行きます (へ is read “e”).',
      'に also marks a specific time: 七時に起きます (I get up at seven). Words like 今日, 明日, 毎日 take no particle.',
      'で marks where an action happens: 図書館で勉強します (I study at the library).',
      'で also marks the means: バスで行きます (I go by bus), はしで食べます (I eat with chopsticks).',
    ],
    breakdown: {
      ja: '毎日|まいにち バス で 学校|がっこう に 行きます|いきます 。',
      en: 'I go to school by bus every day.',
      parts: [
        { jp: '毎日|まいにち', role: 'every day (no particle)' },
        { jp: 'バス で', role: 'by bus (means)' },
        { jp: '学校|がっこう に', role: 'to school (destination)' },
        { jp: '行きます|いきます', role: 'go' },
      ],
    },
    examples: [
      { ja: '図書館|としょかん で 勉強|べんきょう します 。', en: 'I study at the library.' },
      { ja: '七時|しちじ に 起きます|おきます 。', en: 'I get up at seven.' },
      { ja: '日曜日|にちようび に 京都|きょうと へ 行きます|いきます 。', en: 'I’m going to Kyoto on Sunday.' },
    ],
    exercises: [
      choiceJa('g-de-ni-1', 'particle', 'Fill in the particle', { jp: '電車|でんしゃ ＿ 会社|かいしゃ に 行きます|いきます 。', en: 'I go to the office by train.' }, [
        'で',
        ['に', 'に here would make the train a destination.'],
        ['を', 'を marks objects.'],
        ['の', '電車の会社 would be “a train company”.'],
      ], 'Means of transport: で.'),
      choiceJa('g-de-ni-2', 'particle', 'Fill in the particle', { jp: 'カフェ ＿ コーヒー を 飲みます|のみます 。', en: 'I drink coffee at a café.' }, [
        'で',
        ['に', 'に is for existing somewhere or going somewhere, not where an action happens.'],
        ['を', 'コーヒー already has を.'],
        ['へ', 'へ marks a direction or destination.'],
      ], 'Where an action happens: で.'),
      choiceJa('g-de-ni-3', 'particle', 'Fill in the particle', { jp: '九時|くじ ＿ 寝ます|ねます 。', en: 'I go to bed at nine.' }, [
        'に',
        ['で', 'Times don’t take で.'],
        ['を', 'を marks objects.'],
        ['の', '九時の寝ます isn’t a sentence.'],
      ], 'Clock times take に.'),
      choiceEn('g-de-ni-4', 'meaning', 'What does this mean?', { jp: 'ミカ さん は 飛行機|ひこうき で 日本|にほん へ 行きます|いきます 。' }, [
        'Mika is going to Japan by plane.',
        ['Mika is flying from Japan.', 'へ means “to”, not “from” (from is から).'],
        ['Mika is in Japan on a plane.', '行きます is “go”, not “is in”.'],
        ['Mika doesn’t go to Japan by plane.', 'That would be 行きません.'],
      ], '飛行機で = by plane; 日本へ = to Japan.'),
      mistake('g-de-ni-5', '公園|こうえん に サッカー を します 。', 'に', ['で', 'を', 'が'], 'I play soccer in the park.', 'Where an action happens takes で.'),
      order('g-de-ni-6', 'I’ll go to the station by taxi.', ['タクシー', 'で', '駅|えき', 'に', '行きます|いきます', '。'], 'Means + で, destination + に, verb last.', [[2, 3, 0, 1, 4, 5]]),
    ],
  },
  {
    id: 'g-to',
    title: 'と — “and” and “with”',
    pattern: 'A と B ・ person と',
    summary: 'Join nouns with と, and say who you do something with.',
    explanation: [
      'と joins nouns into a complete list: パンと卵 (bread and eggs). It joins nouns only, not sentences.',
      'After a person, と means “with”: 友達と映画を見ます (I watch a movie with a friend).',
      'Ask “with whom?” with だれと: 「だれと行きますか。」',
    ],
    breakdown: {
      ja: '友達|ともだち と 映画|えいが を 見ます|みます 。',
      en: 'I watch a movie with a friend.',
      parts: [
        { jp: '友達|ともだち と', role: 'with a friend' },
        { jp: '映画|えいが を', role: 'a movie (object)' },
        { jp: '見ます|みます', role: 'watch' },
      ],
    },
    examples: [
      { ja: 'パン と 卵|たまご を 食べます|たべます 。', en: 'I eat bread and eggs.' },
      { ja: 'ハナ さん と ソラ さん は 学生|がくせい です 。', en: 'Hana and Sora are students.' },
      { ja: 'だれ と 行きます|いきます か 。', en: 'Who are you going with?' },
    ],
    exercises: [
      choiceJa('g-to-1', 'particle', 'Fill in the particle', { jp: '家族|かぞく ＿ 旅行|りょこう します 。', en: 'I travel with my family.' }, [
        'と',
        ['を', 'を would make the family the object of travelling.'],
        ['に', 'に marks destinations.'],
        ['も', 'も means “also”: the family also travels.'],
      ], 'Person + と = with that person.'),
      choiceEn('g-to-2', 'meaning', 'What does this mean?', { jp: '犬|いぬ と 猫|ねこ が います 。' }, [
        'There is a dog and a cat.',
        ['The dog is a cat.', 'と joins two separate nouns.'],
        ['There is a dog but no cat.', 'There is no negative.'],
        ['There is a cat’s dog.', 'That would use の.'],
      ], 'A と B = A and B.'),
      choiceJa('g-to-3', 'reply', 'Answer Sora', { jp: 'だれ と 行きます|いきます か 。', speaker: 'ソラ' }, [
        '母|はは と 行きます|いきます 。',
        ['母|はは を 行きます|いきます 。', 'を doesn’t mean “with”.'],
        ['母|はは に 行きます|いきます 。', 'That sounds like going to your mother.'],
        ['はい 、 行きます|いきます 。', '“With whom” can’t be answered with yes.'],
      ], 'Person + と.'),
      order('g-to-4', 'I go shopping with Hana.', ['ハナ', 'さん', 'と', '買い物|かいもの', 'に', '行きます|いきます', '。'], 'ハナさんと (with Hana) 買い物に (shopping) 行きます.', [[3, 4, 0, 1, 2, 5, 6]]),
      mistake('g-to-5', 'レン さん の 公園|こうえん を 歩きます|あるきます 。', 'の', ['と', 'を', 'が'], 'I walk in the park with Ren.', '“With Ren” is レンさんと.'),
      match('g-to-6', [
        ['と', 'and; with'],
        ['も', 'also, too'],
        ['の', '’s; of'],
        ['を', 'marks the object'],
      ]),
    ],
  },
  {
    id: 'g-past',
    title: 'Past tense — ました, でした, かったです',
    pattern: '…ました / …でした / …かったです',
    summary: 'Talk about yesterday: what you did, what it was, and how it was.',
    explanation: [
      'Verbs: ます → ました (did), ません → ませんでした (didn’t): 見ました, 食べませんでした.',
      'Nouns and な-adjectives: です → でした (was): 雨でした, 静かでした.',
      'い-adjectives change themselves: おいしい → おいしかったです (was delicious). Never “おいしいでした”.',
      'いい → よかったです (was good).',
    ],
    breakdown: {
      ja: '昨日|きのう 映画|えいが を 見ました|みました 。',
      en: 'I watched a movie yesterday.',
      parts: [
        { jp: '昨日|きのう', role: 'yesterday' },
        { jp: '映画|えいが を', role: 'a movie (object)' },
        { jp: '見ました|みました', role: 'watched (ます → ました)' },
      ],
    },
    examples: [
      { ja: '朝ご飯|あさごはん を 食べませんでした|たべませんでした 。', en: 'I didn’t eat breakfast.' },
      { ja: 'テスト は 難しかった|むずかしかった です 。', en: 'The test was difficult.' },
      { ja: '昨日|きのう は 雨|あめ でした 。', en: 'It was rainy yesterday.' },
    ],
    exercises: [
      choiceJa('g-past-1', 'word', 'Fill in the missing word', { jp: '昨日|きのう 、 ラーメン を ＿ 。', en: 'I ate ramen yesterday.' }, [
        '食べました|たべました',
        ['食べます|たべます', '昨日 (yesterday) needs the past form.'],
        ['食べません|たべません', 'That means “don’t eat”.'],
        ['食べましょう|たべましょう', 'That means “let’s eat”.'],
      ], 'ます → ました.'),
      choiceJa('g-past-2', 'word', 'Fill in the missing word', { jp: 'パーティー は ＿ です 。', en: 'The party was fun.' }, [
        'たのしかった',
        ['たのしい でした', 'A very common mistake: い-adjectives make their own past, never いでした.'],
        ['たのしかった でした', 'The past is already in かった; です stays as it is.'],
        ['たのしくない', 'That means “not fun”.'],
      ], 'たのしい → たのしかったです.'),
      choiceEn('g-past-3', 'meaning', 'What does this mean?', { jp: '先週|せんしゅう は 忙しかった|いそがしかった です 。' }, [
        'Last week was busy.',
        ['Next week will be busy.', '先週 is last week; next week is 来週.'],
        ['Last week wasn’t busy.', 'That would be 忙しくなかったです.'],
        ['I’m busy this week.', 'かった is past.'],
      ], '忙しかったです = was busy.'),
      mistake('g-past-4', '昨日|きのう 、 テレビ を 見ます|みます 。', '見ます', ['見ました|みました', '見ません|みません', '見て|みて'], 'I watched TV yesterday.', 'Yesterday needs the past form: 見ました.'),
      choiceJa('g-past-5', 'reply', 'Answer Hana', { jp: '週末|しゅうまつ は どう でした か 。', speaker: 'ハナ' }, [
        'とても 楽しかった|たのしかった です 。',
        ['とても 楽しい|たのしい でした 。', 'い-adjectives don’t take でした.'],
        ['はい 、 週末|しゅうまつ です 。', '“How was it?” isn’t answered with yes.'],
        ['楽しく|たのしく ない です か 。', 'That asks a question back.'],
      ], 'どうでしたか = how was it? → 楽しかったです.'),
      order('g-past-6', 'I didn’t go to school yesterday.', ['昨日|きのう', '学校|がっこう', 'に', '行きませんでした|いきませんでした', '。'], 'Time, destination + に, past negative verb.', [[1, 2, 0, 3, 4]]),
    ],
  },
  {
    id: 'g-suki',
    title: '好き・ほしい・〜たい — likes and wants',
    pattern: 'A が 好き / A が ほしい / verb-たい',
    summary: 'Say what you like, what you want, and what you want to do.',
    explanation: [
      '好き (like) and きらい (dislike) are な-adjectives. The thing you like takes が: 犬が好きです. 大好き = love.',
      'ほしい (want) is for things: 新しいくつがほしいです (I want new shoes).',
      'To want to do something, change ます to たい: 食べます → 食べたいです (I want to eat). Negative: 食べたくないです.',
      'Use these about yourself; for other people Japanese uses different patterns you’ll meet later.',
    ],
    breakdown: {
      ja: '私|わたし は 犬|いぬ が 好き|すき です 。',
      en: 'I like dogs.',
      parts: [
        { jp: '私|わたし は', role: 'I (topic)' },
        { jp: '犬|いぬ が', role: 'dogs (the thing liked + が)' },
        { jp: '好き|すき です', role: 'like' },
      ],
    },
    examples: [
      { ja: 'ソラ さん は 野菜|やさい が きらい です 。', en: 'Sora doesn’t like vegetables.' },
      { ja: '日本|にほん に 行きたい|いきたい です 。', en: 'I want to go to Japan.' },
      { ja: '新しい|あたらしい くつ が ほしい です 。', en: 'I want new shoes.' },
    ],
    exercises: [
      choiceJa('g-suki-1', 'particle', 'Fill in the particle', { jp: 'ハナ さん は ケーキ ＿ 大好き|だいすき です 。', en: 'Hana loves cake.' }, [
        'が',
        ['を', 'You may hear を in casual speech, but が is the standard choice with 好き.'],
        ['に', 'に marks places and times.'],
        ['で', 'で marks where or how.'],
      ], 'The thing liked takes が.'),
      choiceJa('g-suki-2', 'word', 'Fill in the missing word', { jp: 'すし を ＿ です 。', en: 'I want to eat sushi.' }, [
        '食べたい|たべたい',
        ['食べます|たべます', '食べますです is not grammatical.'],
        ['食べ|たべ', 'The stem needs たい.'],
        ['食べる|たべる ほしい', 'ほしい is for things, not actions.'],
      ], '食べます → 食べたいです.'),
      choiceEn('g-suki-3', 'meaning', 'What does this mean?', { jp: 'ミカ さん は 旅行|りょこう が 好き|すき です 。' }, [
        'Mika likes travelling.',
        ['Mika wants to travel today.', 'There is no たい or 今日.'],
        ['Mika doesn’t like travelling.', 'That would be きらい or 好きじゃない.'],
        ['Mika travels with a friend.', 'There is no と or 友達.'],
      ], '旅行が好きです = likes travel.'),
      choiceJa('g-suki-4', 'reply', 'Answer Ren', { jp: '何|なに が 食べたい|たべたい です か 。', speaker: 'レン' }, [
        'ラーメン が 食べたい|たべたい です 。',
        ['ラーメン が 好き|すき じゃないです か 。', 'That asks a question back.'],
        ['はい 、 食べたい|たべたい です 。', '“What” can’t be answered with yes.'],
        ['ラーメン を 食べました|たべました 。', 'That says what you ate, not what you want.'],
      ], 'Name the thing + が食べたいです.'),
      mistake('g-suki-5', '私|わたし は 猫|ねこ を ほしい です 。', 'を', ['が', 'に', 'で'], 'I want a cat.', 'ほしい takes が.'),
      order('g-suki-6', 'I want to see Mount Fuji.', ['富士山|ふじさん', 'が', '見たい|みたい', 'です', '。'], 'With たい both が and を are heard; が is the classic choice.'),
    ],
  },
  {
    id: 'g-te',
    title: '〜てください・〜ませんか・〜ましょう — requests and invitations',
    pattern: 'verb-て ください / …ませんか / …ましょう',
    summary: 'Ask politely, invite someone, and suggest doing something together.',
    explanation: [
      'Please do…: the て-form of a verb + ください. Useful ones: 見て (look), 待って (wait), 書いて (write), 言って (say), 来て (come).',
      'Won’t you…? / Would you like to…?: change ます to ませんか. 「一緒に食べませんか。」 is a friendly invitation.',
      'Let’s…: change ます to ましょう. 「行きましょう！」 accepts an invitation or suggests going.',
    ],
    breakdown: {
      ja: 'ちょっと 待って|まって ください 。',
      en: 'Please wait a moment.',
      parts: [
        { jp: 'ちょっと', role: 'a little, a moment' },
        { jp: '待って|まって', role: 'wait (て-form of 待ちます)' },
        { jp: 'ください', role: 'please' },
      ],
    },
    examples: [
      { ja: 'ゆっくり 話して|はなして ください 。', en: 'Please speak slowly.' },
      { ja: '一緒|いっしょ に 昼ご飯|ひるごはん を 食べません|たべません か 。', en: 'Would you like to have lunch together?' },
      { ja: 'いい です ね 。 行きましょう|いきましょう ！', en: 'Sounds good. Let’s go!' },
    ],
    exercises: [
      choiceJa('g-te-1', 'word', 'Fill in the missing word', { jp: 'もう 一度|いちど ＿ ください 。', en: 'Please say it once more.' }, [
        '言って|いって',
        ['言います|いいます', 'ください follows the て-form, not ます.'],
        ['言う|いう', 'ください follows the て-form.'],
        ['言いましょう|いいましょう', 'That means “let’s say”.'],
      ], 'て-form + ください.'),
      choiceEn('g-te-2', 'meaning', 'What does this mean?', { jp: '明日|あした 一緒|いっしょ に 映画|えいが を 見ません|みません か 。' }, [
        'Would you like to watch a movie together tomorrow?',
        ['I won’t watch a movie tomorrow.', 'ませんか is an invitation, not a refusal.'],
        ['Did you watch a movie yesterday?', '明日 is tomorrow and there is no past.'],
        ['Please watch the movie tomorrow.', 'That would be 見てください.'],
      ], '〜ませんか = won’t you…? (invitation).'),
      choiceJa('g-te-3', 'reply', 'Accept Hana’s invitation', { jp: 'カフェ に 行きません|いきません か 。', speaker: 'ハナ' }, [
        'いい です ね 。 行きましょう|いきましょう 。',
        ['いいえ 、 行きません|いきません か 。', 'That repeats the invitation as a question.'],
        ['はい 、 カフェ です 。', 'That says “Yes, it’s a café.”'],
        ['行って|いって ください か 。', 'ください doesn’t take か this way.'],
      ], 'いいですね (sounds good) + 行きましょう (let’s go).'),
      order('g-te-4', 'Please write your name here.', ['ここ', 'に', '名前|なまえ', 'を', '書いて|かいて', 'ください', '。'], 'Place + に, object + を, て-form + ください.', [[2, 3, 0, 1, 4, 5, 6]]),
      mistake('g-te-5', 'すみません 、 ちょっと 待ちます|まちます ください 。', '待ちます', ['待って|まって', '待ちましょう|まちましょう', '待った|まった'], 'Excuse me, please wait a moment.', 'ください needs the て-form: 待って.'),
      match('g-te-6', [
        ['ちょっと 待って|まって ください 。', 'Please wait a moment.'],
        ['行きましょう|いきましょう 。', 'Let’s go.'],
        ['一緒|いっしょ に 食べません|たべません か 。', 'Won’t you eat with me?'],
        ['もう 一度|いちど お願い|おねがい します 。', 'Once more, please.'],
      ]),
    ],
  },
];

export function getGrammarPoint(id: string): GrammarPoint | undefined {
  return GRAMMAR_POINTS.find((g) => g.id === id);
}
