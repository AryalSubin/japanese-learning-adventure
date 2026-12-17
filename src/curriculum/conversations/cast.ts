import type { CastId, CastMember, Register } from '../../types/conversation';

/** The recurring characters. Everything about them is original to this app. */
export const CAST: Record<CastId, CastMember> = {
  hana: {
    id: 'hana',
    ja: 'ハナ',
    name: 'Hana',
    role: 'University student, full of energy, always thinking about food.',
    voice: 'Bright and quick. Lots of ！ and えっ. Casual with friends, polite with teachers.',
    tone: 'shu',
  },
  ren: {
    id: 'ren',
    ja: 'レン',
    name: 'Ren',
    role: 'Hana’s classmate. Calm, reads a lot, a little sarcastic.',
    voice: 'Short, dry casual sentences (…だね, はいはい). Polite only when he has to be.',
    tone: 'ai',
  },
  mika: {
    id: 'mika',
    ja: 'ミカ',
    name: 'Mika',
    role: 'New to the class. Curious, asks everything, loves travelling.',
    voice: 'Lots of questions (…ですか, …の？). Polite at first, casual once she knows you.',
    tone: 'matcha',
  },
  sora: {
    id: 'sora',
    ja: 'ソラ',
    name: 'Sora',
    role: 'The sleepy one. Lazy, funny, secretly kind.',
    voice: 'Slow and short, trailing off with …. Uses ぼく for “I”.',
    tone: 'kin',
  },
  mori: {
    id: 'mori',
    ja: '森先生|もりせんせい',
    name: 'Mori-sensei',
    role: 'Their Japanese teacher. Kind and patient.',
    voice: 'Clear, polite です/ます Japanese. Students call her 先生 (せんせい).',
    tone: 'sumi',
  },
  aoi: {
    id: 'aoi',
    ja: 'アオイ',
    name: 'Aoi',
    role: 'Hana’s senior at her part-time café job.',
    voice: 'Polite work Japanese, with a sense of humour.',
    tone: 'sakura',
  },
  clerk: {
    id: 'clerk',
    ja: '店員|てんいん',
    name: 'Staff',
    role: 'A shop or restaurant worker.',
    voice: 'Very polite set phrases used with customers (いらっしゃいませ, かしこまりました).',
    tone: 'sumi',
  },
  stranger: {
    id: 'stranger',
    ja: '男|おとこ の 人|ひと',
    name: 'Passer-by',
    role: 'A helpful man on the street.',
    voice: 'Polite です/ます Japanese with a stranger.',
    tone: 'sumi',
  },
  all: {
    id: 'all',
    ja: 'みんな',
    name: 'Everyone',
    role: 'The whole group together.',
    voice: '',
    tone: 'sumi',
  },
};

export const castMember = (id: CastId): CastMember => CAST[id];

export const REGISTER_LABEL: Record<Register, string> = {
  polite: 'Polite (です・ます)',
  casual: 'Casual (friends)',
  mixed: 'Polite + casual',
};
