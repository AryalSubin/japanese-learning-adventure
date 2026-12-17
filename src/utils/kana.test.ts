import { describe, expect, it } from 'vitest';
import { canonicalRomaji, kanaToRomaji, toHiragana, typedAnswerMatches } from './kana';
import { jpPlain, jpRomaji, parseJp, rubySegments } from './furigana';

describe('kanaToRomaji (modified Hepburn)', () => {
  it.each([
    ['ねこ', 'neko'],
    ['がっこう', 'gakkō'],
    ['まっちゃ', 'matcha'],
    ['おおきい', 'ōkii'],
    ['おにいさん', 'oniisan'],
    ['おねえさん', 'onēsan'],
    ['おばあさん', 'obāsan'],
    ['せんせい', 'sensei'],
    ['ぎゅうにゅう', 'gyūnyū'],
    ['きんえん', "kin'en"],
    ['こんやく', "kon'yaku"],
    ['コーヒー', 'kōhī'],
    ['テレビ', 'terebi'],
    ['パーティー', 'pātī'],
    ['フォーク', 'fōku'],
    ['チェック', 'chekku'],
    ['ウィンドウ', 'windou'],
    ['ベッド', 'beddo'],
    ['アメリカ', 'amerika'],
    ['ティッシュ', 'tisshu'],
    ['ディズニー', 'dizunī'],
    ['ヴァイオリン', 'vaiorin'],
  ])('%s → %s', (kana, romaji) => {
    expect(kanaToRomaji(kana)).toBe(romaji);
  });

  it('reads particles as wa, e and o', () => {
    expect(kanaToRomaji('は', { particle: true })).toBe('wa');
    expect(kanaToRomaji('へ', { particle: true })).toBe('e');
    expect(kanaToRomaji('を', { particle: true })).toBe('o');
    expect(kanaToRomaji('は')).toBe('ha');
  });

  it('converts katakana to hiragana', () => {
    expect(toHiragana('カタカナー')).toBe('かたかなー');
  });
});

describe('typed answers', () => {
  it('accepts kana, romaji and long-vowel spellings', () => {
    expect(typedAnswerMatches('inu', 'いぬ')).toBe(true);
    expect(typedAnswerMatches('いぬ', 'inu')).toBe(true);
    expect(typedAnswerMatches('gakkou', 'gakkō')).toBe(true);
    expect(typedAnswerMatches('gakko', 'gakkō')).toBe(false);
    expect(typedAnswerMatches('koohii', 'コーヒー')).toBe(true);
    expect(typedAnswerMatches('コーヒー', 'kōhī')).toBe(true);
    expect(typedAnswerMatches('', 'inu')).toBe(false);
    expect(canonicalRomaji("Kin'en")).toBe('kinen');
  });
});

describe('learner markup', () => {
  it('parses readings, particles and punctuation', () => {
    const t = parseJp('私|わたし は 学生|がくせい です 。');
    expect(t.map((x) => x.kind)).toEqual(['word', 'particle', 'word', 'word', 'punct']);
    expect(jpPlain('私|わたし は 学生|がくせい です 。')).toBe('私は学生です。');
    expect(jpRomaji('私|わたし は 学生|がくせい です 。')).toBe('watashi wa gakusei desu.');
  });

  it('romanises quotes, overrides and questions', () => {
    expect(jpRomaji('ハナ=Hana 「 こんにちは=konnichiwa ！ 」')).toBe('Hana "konnichiwa!"');
    expect(jpRomaji('どこ に 行きます|いきます か ？')).toBe('doko ni ikimasu ka?');
    expect(jpRomaji('学校|がっこう へ 行きます|いきます 。')).toBe('gakkō e ikimasu.');
  });

  it('puts furigana only over kanji', () => {
    expect(rubySegments('食べます', 'たべます')).toEqual([{ text: '食', rt: 'た' }, { text: 'べます' }]);
    expect(rubySegments('お茶', 'おちゃ')).toEqual([{ text: 'お' }, { text: '茶', rt: 'ちゃ' }]);
    expect(rubySegments('食べ物', 'たべもの')).toEqual([{ text: '食', rt: 'た' }, { text: 'べ' }, { text: '物', rt: 'もの' }]);
    expect(rubySegments('日本', 'にほん')).toEqual([{ text: '日本', rt: 'にほん' }]);
    expect(rubySegments('ねこ', 'ねこ')).toEqual([{ text: 'ねこ' }]);
  });
});
