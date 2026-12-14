import type { ExampleWord, KanaItem } from '../../types/curriculum';

/**
 * Dakuten (゛, "voicing marks") and handakuten (゜, "half-voicing circle").
 *
 * Dakuten voice the consonant: k→g, s→z, t→d, h→b. Handakuten turn h→p.
 * Exceptions in modified Hepburn: じ = ji, ぢ = ji, づ = zu. ぢ and づ sound the
 * same as じ and ず and appear mostly where ち/つ become voiced in compounds
 * (はな + ち → はなぢ) or after the same kana (ちぢむ, つづく).
 */

interface VoicedSpec {
  kana: string;
  romaji: string;
  id?: string;
  base: string;
  row: string;
  group: 'dakuten' | 'handakuten';
  examples: ExampleWord[];
  pronunciation?: string;
}

const ROW_NOTES: Record<string, string> = {
  g: 'The k sound becomes a voiced g, as in "go". Your throat buzzes when you say it.',
  z: 'The s sound becomes a voiced z, as in "zoo".',
  d: 'The t sound becomes a voiced d, as in "do".',
  b: 'The h sound becomes b, as in "boat". Dakuten turn h into b, not v.',
  p: 'The small circle (handakuten) turns h into p, as in "pop". Only the H row uses it.',
};

const voiced = (s: VoicedSpec): KanaItem => ({
  kind: 'kana',
  moduleId: 'hiragana',
  id: s.id ?? `hira-${s.romaji}`,
  kana: s.kana,
  romaji: s.romaji,
  group: s.group,
  row: s.row,
  baseId: s.base,
  pronunciation: s.pronunciation ?? ROW_NOTES[s.row] ?? '',
  examples: s.examples,
});

export const DAKUTEN_HIRAGANA: readonly KanaItem[] = [
  // G row: か → が
  voiced({ kana: 'が', romaji: 'ga', base: 'hira-ka', row: 'g', group: 'dakuten', examples: [
    { kana: 'かがみ', romaji: 'kagami', meaning: 'mirror' },
    { kana: 'ながい', romaji: 'nagai', meaning: 'long' },
  ] }),
  voiced({ kana: 'ぎ', romaji: 'gi', base: 'hira-ki', row: 'g', group: 'dakuten', examples: [
    { kana: 'かぎ', romaji: 'kagi', meaning: 'key' },
    { kana: 'うさぎ', romaji: 'usagi', meaning: 'rabbit' },
  ] }),
  voiced({ kana: 'ぐ', romaji: 'gu', base: 'hira-ku', row: 'g', group: 'dakuten', examples: [
    { kana: 'かぐ', romaji: 'kagu', meaning: 'furniture' },
    { kana: 'すぐ', romaji: 'sugu', meaning: 'soon, right away' },
  ] }),
  voiced({ kana: 'げ', romaji: 'ge', base: 'hira-ke', row: 'g', group: 'dakuten', examples: [
    { kana: 'ひげ', romaji: 'hige', meaning: 'beard, moustache' },
    { kana: 'げた', romaji: 'geta', meaning: 'wooden sandals' },
  ] }),
  voiced({ kana: 'ご', romaji: 'go', base: 'hira-ko', row: 'g', group: 'dakuten', examples: [
    { kana: 'たまご', romaji: 'tamago', meaning: 'egg' },
    { kana: 'ごみ', romaji: 'gomi', meaning: 'rubbish, trash' },
  ] }),

  // Z row: さ → ざ (じ = ji)
  voiced({ kana: 'ざ', romaji: 'za', base: 'hira-sa', row: 'z', group: 'dakuten', examples: [
    { kana: 'ひざ', romaji: 'hiza', meaning: 'knee' },
    { kana: 'ざる', romaji: 'zaru', meaning: 'bamboo strainer' },
  ] }),
  voiced({ kana: 'じ', romaji: 'ji', base: 'hira-shi', row: 'z', group: 'dakuten',
    pronunciation: 'Voiced し: pronounced "ji" as in "jeep" (not "zi").',
    examples: [
      { kana: 'じかん', romaji: 'jikan', meaning: 'time' },
      { kana: 'ふじ', romaji: 'fuji', meaning: 'wisteria' },
    ] }),
  voiced({ kana: 'ず', romaji: 'zu', base: 'hira-su', row: 'z', group: 'dakuten', examples: [
    { kana: 'みず', romaji: 'mizu', meaning: 'water' },
    { kana: 'ちず', romaji: 'chizu', meaning: 'map' },
  ] }),
  voiced({ kana: 'ぜ', romaji: 'ze', base: 'hira-se', row: 'z', group: 'dakuten', examples: [
    { kana: 'かぜ', romaji: 'kaze', meaning: 'wind; a cold' },
    { kana: 'ぜんぶ', romaji: 'zenbu', meaning: 'all, everything', note: 'ぶ is taught in the B-row lesson.' },
  ] }),
  voiced({ kana: 'ぞ', romaji: 'zo', base: 'hira-so', row: 'z', group: 'dakuten', examples: [
    { kana: 'かぞく', romaji: 'kazoku', meaning: 'family' },
    { kana: 'なぞ', romaji: 'nazo', meaning: 'mystery, riddle' },
  ] }),

  // D row: た → だ (ぢ = ji, づ = zu)
  voiced({ kana: 'だ', romaji: 'da', base: 'hira-ta', row: 'd', group: 'dakuten', examples: [
    { kana: 'からだ', romaji: 'karada', meaning: 'body' },
    { kana: 'だれ', romaji: 'dare', meaning: 'who' },
  ] }),
  voiced({ kana: 'ぢ', romaji: 'ji', id: 'hira-dji', base: 'hira-chi', row: 'd', group: 'dakuten',
    pronunciation: 'Sounds exactly like じ ("ji"). It is rare: mainly used when ち becomes voiced in a compound (はな + ち → はなぢ) or right after ち (ちぢむ).',
    examples: [
      { kana: 'はなぢ', romaji: 'hanaji', meaning: 'nosebleed' },
      { kana: 'ちぢむ', romaji: 'chijimu', meaning: 'to shrink' },
    ] }),
  voiced({ kana: 'づ', romaji: 'zu', id: 'hira-dzu', base: 'hira-tsu', row: 'd', group: 'dakuten',
    pronunciation: 'Sounds exactly like ず ("zu"). It is rare: mainly used when つ becomes voiced in a compound or right after つ (つづく).',
    examples: [
      { kana: 'つづく', romaji: 'tsuzuku', meaning: 'to continue' },
      { kana: 'こづつみ', romaji: 'kozutsumi', meaning: 'parcel' },
    ] }),
  voiced({ kana: 'で', romaji: 'de', base: 'hira-te', row: 'd', group: 'dakuten', examples: [
    { kana: 'そで', romaji: 'sode', meaning: 'sleeve' },
    { kana: 'でんわ', romaji: 'denwa', meaning: 'telephone' },
  ] }),
  voiced({ kana: 'ど', romaji: 'do', base: 'hira-to', row: 'd', group: 'dakuten', examples: [
    { kana: 'まど', romaji: 'mado', meaning: 'window' },
    { kana: 'どこ', romaji: 'doko', meaning: 'where' },
  ] }),

  // B row: は → ば
  voiced({ kana: 'ば', romaji: 'ba', base: 'hira-ha', row: 'b', group: 'dakuten', examples: [
    { kana: 'ばら', romaji: 'bara', meaning: 'rose' },
    { kana: 'かばん', romaji: 'kaban', meaning: 'bag' },
  ] }),
  voiced({ kana: 'び', romaji: 'bi', base: 'hira-hi', row: 'b', group: 'dakuten', examples: [
    { kana: 'えび', romaji: 'ebi', meaning: 'shrimp' },
    { kana: 'へび', romaji: 'hebi', meaning: 'snake' },
  ] }),
  voiced({ kana: 'ぶ', romaji: 'bu', base: 'hira-fu', row: 'b', group: 'dakuten',
    pronunciation: 'Voiced ふ: pronounced "bu" with both lips, as in "book".',
    examples: [
      { kana: 'ぶた', romaji: 'buta', meaning: 'pig' },
      { kana: 'かぶ', romaji: 'kabu', meaning: 'turnip' },
    ] }),
  voiced({ kana: 'べ', romaji: 'be', base: 'hira-he', row: 'b', group: 'dakuten', examples: [
    { kana: 'かべ', romaji: 'kabe', meaning: 'wall' },
    { kana: 'たべる', romaji: 'taberu', meaning: 'to eat' },
  ] }),
  voiced({ kana: 'ぼ', romaji: 'bo', base: 'hira-ho', row: 'b', group: 'dakuten', examples: [
    { kana: 'ぼく', romaji: 'boku', meaning: 'I, me (casual, mostly used by boys and men)' },
    { kana: 'つぼ', romaji: 'tsubo', meaning: 'pot, jar' },
  ] }),

  // P row: は → ぱ (handakuten)
  voiced({ kana: 'ぱ', romaji: 'pa', base: 'hira-ha', row: 'p', group: 'handakuten', examples: [
    { kana: 'かんぱい', romaji: 'kanpai', meaning: 'cheers! (a toast)' },
    { kana: 'ぱたぱた', romaji: 'patapata', meaning: 'flapping, pitter-patter' },
  ] }),
  voiced({ kana: 'ぴ', romaji: 'pi', base: 'hira-hi', row: 'p', group: 'handakuten', examples: [
    { kana: 'ぴかぴか', romaji: 'pikapika', meaning: 'sparkling, shiny' },
    { kana: 'えんぴつ', romaji: 'enpitsu', meaning: 'pencil' },
  ] }),
  voiced({ kana: 'ぷ', romaji: 'pu', base: 'hira-fu', row: 'p', group: 'handakuten', examples: [
    { kana: 'てんぷら', romaji: 'tenpura', meaning: 'tempura' },
    { kana: 'きっぷ', romaji: 'kippu', meaning: 'ticket', note: 'The small っ doubles the next consonant (Chapter 4).' },
  ] }),
  voiced({ kana: 'ぺ', romaji: 'pe', base: 'hira-he', row: 'p', group: 'handakuten', examples: [
    { kana: 'ぺこぺこ', romaji: 'pekopeko', meaning: 'starving; bowing repeatedly' },
    { kana: 'ぺらぺら', romaji: 'perapera', meaning: 'fluent (speech)' },
  ] }),
  voiced({ kana: 'ぽ', romaji: 'po', base: 'hira-ho', row: 'p', group: 'handakuten', examples: [
    { kana: 'さんぽ', romaji: 'sanpo', meaning: 'a walk, stroll' },
    { kana: 'たんぽぽ', romaji: 'tanpopo', meaning: 'dandelion' },
  ] }),
];
