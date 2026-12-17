import type { JpMarkup } from './curriculum';
import type { Exercise } from './exercise';

export type CastId = 'hana' | 'ren' | 'mika' | 'sora' | 'mori' | 'aoi' | 'clerk' | 'stranger' | 'all';

export interface CastMember {
  id: CastId;
  /** Name as written in Japanese. */
  ja: JpMarkup;
  name: string;
  /** One line about who they are. */
  role: string;
  /** How they talk, for the character notes. */
  voice: string;
  /** Accent colour token for the speaker tag (paired with the name, never colour alone). */
  tone: 'shu' | 'matcha' | 'ai' | 'kin' | 'sakura' | 'sumi';
}

export interface DialogueLine {
  speaker: CastId;
  ja: JpMarkup;
  en: string;
  /** Words worth a gloss: [markup, meaning]. */
  vocab?: readonly (readonly [JpMarkup, string])[];
  /** A short grammar hint for this line. */
  grammar?: string;
  /** Culture, register or character note. */
  note?: string;
}

export type Register = 'polite' | 'casual' | 'mixed';

export interface Conversation {
  id: string;
  title: string;
  titleJa: JpMarkup;
  /** The everyday situation, e.g. "Ordering at a restaurant". */
  scenario: string;
  /** One-line setting shown before the dialogue. */
  setting: string;
  register: Register;
  /** 1 = first weeks, 5 = most demanding. */
  level: 1 | 2 | 3 | 4 | 5;
  /** Grammar lessons this conversation leans on (ids of grammar points). */
  grammar: readonly string[];
  lines: readonly DialogueLine[];
  exercises: readonly Exercise[];
}
