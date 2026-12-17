/**
 * Kana helpers: script detection, katakana → hiragana, and modified Hepburn
 * romanisation (the convention used across the app: macrons for long ā ū ē ō,
 * long i written "ii" in native words and "ī" with the katakana bar, えい as
 * "ei", ん before a vowel or y as "n'", particles は/へ/を as wa/e/o).
 *
 * Long-vowel macrons follow spelling, so verbs whose う is an ending, not a
 * lengthening (おもう = omou), need an explicit override in content.
 */

const HIRA_START = 0x3041;
const HIRA_END = 0x3096;
const KATA_START = 0x30a1;
const KATA_END = 0x30f6;

export const isHiragana = (ch: string) => {
  const c = ch.codePointAt(0) ?? 0;
  return (c >= HIRA_START && c <= HIRA_END) || ch === 'ゝ' || ch === 'ゞ';
};
export const isKatakana = (ch: string) => {
  const c = ch.codePointAt(0) ?? 0;
  return (c >= KATA_START && c <= KATA_END) || ch === 'ー' || ch === 'ヽ' || ch === 'ヾ';
};
export const isKana = (ch: string) => isHiragana(ch) || isKatakana(ch);
/** CJK unified ideographs (common block) and the repeat mark 々. */
export const isKanji = (ch: string) => {
  const c = ch.codePointAt(0) ?? 0;
  return (c >= 0x4e00 && c <= 0x9fff) || (c >= 0x3400 && c <= 0x4dbf) || ch === '々';
};
export const hasKanji = (s: string) => [...s].some(isKanji);
export const kanjiIn = (s: string) => [...s].filter(isKanji);
export const isAllKatakana = (s: string) => [...s].every((ch) => isKatakana(ch) || /[\s・]/.test(ch));

/** Converts katakana to hiragana; everything else is kept (including ー). */
export function toHiragana(s: string): string {
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    out += c >= KATA_START && c <= KATA_END ? String.fromCodePoint(c - 0x60) : ch;
  }
  return out;
}

const BASE: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ゔ: 'vu',
  // Small vowels on their own (rare): treated as the vowel.
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ゎ: 'wa',
};

/** Two-character units: yōon and the extended combinations used for loanwords. */
const COMBO: Record<string, string> = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo', ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  // Extended (mostly katakana loanwords)
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', ふゅ: 'fyu',
  てぃ: 'ti', でぃ: 'di', とぅ: 'tu', どぅ: 'du', てゅ: 'tyu', でゅ: 'dyu',
  うぃ: 'wi', うぇ: 'we', うぉ: 'wo', いぇ: 'ye',
  しぇ: 'she', じぇ: 'je', ちぇ: 'che',
  つぁ: 'tsa', つぃ: 'tsi', つぇ: 'tse', つぉ: 'tso',
  ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo',
  くぁ: 'kwa', ぐぁ: 'gwa',
};

const PUNCT: Record<string, string> = {
  '。': '.', '、': ',', '？': '?', '！': '!', '「': '"', '」': '"', '『': '"', '』': '"',
  '…': '...', '～': '~', '〜': '~', '・': ' ', '　': ' ', '（': '(', '）': ')', '：': ':',
};

const MACRON: Record<string, string> = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' };
const LAST_VOWEL = /[aiueo]$/;

export interface RomajiOptions {
  /** The text is a standalone particle: は → wa, へ → e, を → o. */
  particle?: boolean;
  /** Collapse native long vowels (おう, おお, うう, ああ, ええ) into macrons. Default true. */
  macrons?: boolean;
}

/** Romanises one word or phrase written in kana. Non-kana characters pass through. */
export function kanaToRomaji(input: string, opts: RomajiOptions = {}): string {
  const macrons = opts.macrons ?? true;
  if (opts.particle) {
    if (input === 'は') return 'wa';
    if (input === 'へ') return 'e';
    if (input === 'を') return 'o';
  }
  const fromKatakana = [...input].map(isKatakana);
  const chars = [...toHiragana(input)];
  const units: { romaji: string; katakana: boolean; kana: string }[] = [];
  let geminate = false;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;
    const kata = fromKatakana[i] ?? false;
    if (ch === 'っ') {
      geminate = true;
      continue;
    }
    if (ch === 'ー') {
      const prev = units[units.length - 1];
      if (prev) {
        const v = prev.romaji.match(LAST_VOWEL)?.[0];
        if (v) prev.romaji = prev.romaji.slice(0, -1) + MACRON[v];
      }
      continue;
    }
    if (PUNCT[ch] !== undefined) {
      units.push({ romaji: PUNCT[ch]!, katakana: kata, kana: ch });
      continue;
    }
    const pair = ch + (chars[i + 1] ?? '');
    let romaji = COMBO[pair];
    let kana = pair;
    if (romaji !== undefined) i++;
    else {
      romaji = BASE[ch];
      kana = ch;
    }
    if (romaji === undefined) {
      units.push({ romaji: ch, katakana: kata, kana: ch });
      geminate = false;
      continue;
    }
    if (geminate) {
      romaji = romaji.startsWith('ch') ? 't' + romaji : romaji[0] + romaji;
      geminate = false;
    }
    units.push({ romaji, katakana: kata, kana });
  }

  // ん before a vowel or y is written n'.
  for (let i = 0; i < units.length - 1; i++) {
    if (units[i]!.kana === 'ん' && /^[aiueoy]/.test(units[i + 1]!.romaji)) units[i]!.romaji = "n'";
  }

  // Native long vowels (spelled with a second vowel kana) become macrons.
  if (macrons) {
    for (let i = 1; i < units.length; i++) {
      const prev = units[i - 1]!;
      const cur = units[i]!;
      if (prev.katakana || cur.katakana) continue;
      const pv = prev.romaji.match(LAST_VOWEL)?.[0];
      if (!pv || /[āīūēō]/.test(prev.romaji)) continue;
      const long =
        (pv === 'o' && (cur.kana === 'う' || cur.kana === 'お')) ||
        (pv === 'u' && cur.kana === 'う') ||
        (pv === 'a' && cur.kana === 'あ') ||
        (pv === 'e' && cur.kana === 'え');
      if (long) {
        prev.romaji = prev.romaji.slice(0, -1) + MACRON[pv];
        cur.romaji = '';
      }
    }
  }
  return units.map((u) => u.romaji).join('');
}

/**
 * Canonical form for comparing typed answers: lower case, letters only,
 * macrons and "ou" spelled out as double vowels, apostrophes dropped. Kana
 * input is romanised first, so "いぬ", "inu" and "INU" all compare equal.
 */
export function canonicalRomaji(input: string): string {
  // Text with kanji has no reliable romanisation here: compare it exactly instead.
  if ([...input].some(isKanji)) return '';
  const romaji = [...input].some(isKana) ? kanaToRomaji(input.trim(), { macrons: false }) : input;
  return romaji
    .toLowerCase()
    .normalize('NFC')
    .replace(/ā|â/g, 'aa')
    .replace(/ī|î/g, 'ii')
    .replace(/ū|û/g, 'uu')
    .replace(/ē|ê/g, 'ee')
    .replace(/ō|ô/g, 'oo')
    .replace(/ou/g, 'oo')
    .replace(/oh(?=[^aiueo]|$)/g, 'oo')
    .replace(/[^a-z]/g, '');
}

/** True when a typed answer matches a romaji or kana answer, ignoring spacing, case and long-vowel spelling. */
export function typedAnswerMatches(typed: string, ...accepted: string[]): boolean {
  const exact = typed.trim().replace(/\s+/g, '');
  if (exact && accepted.some((a) => a && a.replace(/\s+/g, '') === exact)) return true;
  const t = canonicalRomaji(typed);
  if (!t) return false;
  return accepted.some((a) => a && canonicalRomaji(a) === t);
}
