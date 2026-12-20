import { motion } from 'motion/react';
import { getCompanion, STARTER_COMPANION_ID } from '../../game/companions/definitions';
import type { CompanionMood } from '../../stores/uiStore';
import { companionMoods } from '../shared/motionPresets';
import { ANCHORS, PetBody } from './PetArt';
import { LITE } from '../../motion/gsap';
import './companion.css';

/**
 * Light devices: pets blink and wag in short bursts on one shared clock,
 * instead of endless animations that restyle every frame. Between bursts a
 * pet costs nothing.
 */
if (LITE && typeof window !== 'undefined') {
  const root = document.documentElement;
  const pulse = (cls: string, every: number, lasts: number) =>
    setInterval(() => {
      if (document.hidden) return;
      root.classList.add(cls);
      setTimeout(() => root.classList.remove(cls), lasts);
    }, every);
  pulse('pets-blink', 4300, 260);
  pulse('pets-wag', 5600, 1500);
}

interface Props {
  companionId: string;
  outfitId?: string | undefined;
  accessoryId?: string | undefined;
  mood?: CompanionMood;
  size?: number;
  /** Disable idle motion (e.g. in dense galleries). */
  still?: boolean;
  title?: string;
}

/**
 * Renders any companion from its data definition. All artwork is original
 * vector shapes composed from the definition's ears/tail/marking/palette.
 */
export function CompanionAvatar({ companionId, outfitId, accessoryId, mood = 'idle', size = 160, still = false, title }: Props) {
  const def = getCompanion(companionId) ?? getCompanion(STARTER_COMPANION_ID)!;
  // Endless moods (idle bob, sleepy breathing) run as CSS on the GPU, never as per-frame script.
  const looping = mood === 'idle' || mood === 'sleepy';
  const animate = still || looping ? undefined : companionMoods[mood];
  const a = ANCHORS[def.art];

  // The bob lives on an HTML wrapper: browsers can only hand an animation to the GPU on HTML boxes, not <svg>.
  return (
    <span className={`companion-bob ${!still && looping ? `loop-${mood}` : ''}`}>
    <motion.svg
      className={`companion-avatar pet-${def.art} ${still ? 'is-still' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={title ?? `${def.name} the ${def.species.toLowerCase()}`}
      animate={animate}
      key={mood}
    >
      <ellipse cx="100" cy="188" rx="58" ry="7" fill="rgb(42 38 34 / 0.12)" />
      <PetBody def={def} mood={mood} />
      <g transform={`translate(${a.neck.x - 100} ${a.neck.y - 136}) translate(100 136) scale(${a.neck.w / 100}) translate(-100 -136)`}>
        <Outfit id={outfitId} />
        <NeckAccessory id={accessoryId} />
      </g>
      {accessoryId === 'acc-glasses' && (
        <g fill="rgb(255 255 255 / 0.25)" stroke="#2a2622" strokeWidth="3">
          <circle cx={a.eyes.lx} cy={a.eyes.y} r="13" />
          <circle cx={a.eyes.rx} cy={a.eyes.y} r="13" />
          <path d={`M${a.eyes.lx + 13} ${a.eyes.y - 2}q${(a.eyes.rx - a.eyes.lx - 26) / 2} -6 ${a.eyes.rx - a.eyes.lx - 26} 0`} fill="none" />
        </g>
      )}
      <g transform={`translate(${a.head.x} ${a.head.y}) scale(${a.head.s}) translate(-100 -62)`}>
        <HeadAccessory id={accessoryId} />
      </g>
      {!still && <MoodEffects mood={mood} eyes={a.eyes} />}
    </motion.svg>
    </span>
  );
}

function Outfit({ id }: { id: string | undefined }) {
  switch (id) {
    case 'outfit-scarf':
      return (
        <g>
          <path d="M50 134c30 12 70 12 100 0l2 14c-32 14-72 14-104 0z" fill="#e88aa2" stroke="#2a2622" strokeWidth="3" />
          <path d="M120 142l8 30 14-4-6-28z" fill="#e88aa2" stroke="#2a2622" strokeWidth="3" />
        </g>
      );
    case 'outfit-happi':
      return (
        <g>
          <path d="M42 140c8 26 30 40 58 40s50-14 58-40c-18 6-34 8-58 8s-40-2-58-8z" fill="#f7f1e6" stroke="#2a2622" strokeWidth="3" />
          <path d="M78 146l22 34 22-34" fill="none" stroke="#c3352b" strokeWidth="8" />
        </g>
      );
    case 'outfit-yukata':
      return (
        <g>
          <path d="M40 136c6 30 30 44 60 44s54-14 60-44c-20 8-38 10-60 10s-40-2-60-10z" fill="#2f4a6d" stroke="#1b2a3e" strokeWidth="3" />
          <path d="M80 140l20 26 20-26" fill="none" stroke="#f4efe4" strokeWidth="4" />
          <rect x="62" y="160" width="76" height="10" rx="3" fill="#edb6c4" />
          <g fill="#f4efe4" opacity="0.6">
            <circle cx="60" cy="152" r="3" />
            <circle cx="144" cy="156" r="3" />
          </g>
        </g>
      );
    case 'outfit-ninja':
      return (
        <g>
          <path d="M40 132c6 32 30 48 60 48s54-16 60-48c-20 8-38 10-60 10s-40-2-60-10z" fill="#2a2622" />
          <rect x="60" y="156" width="80" height="8" rx="3" fill="#c3352b" />
        </g>
      );
    case 'outfit-scholar':
      return (
        <g>
          <path d="M40 134c6 30 30 46 60 46s54-16 60-46c-20 8-38 10-60 10s-40-2-60-10z" fill="#3f5729" stroke="#24331a" strokeWidth="3" />
          <path d="M84 140l16 40 16-40" fill="#f4efe4" />
          <circle cx="66" cy="156" r="7" fill="none" stroke="#c49a2c" strokeWidth="3" />
          <circle cx="134" cy="156" r="7" fill="none" stroke="#c49a2c" strokeWidth="3" />
        </g>
      );
    default:
      return null;
  }
}

/** Accessories worn at the neck, drawn in the shared neck space (centre 100,136, width 100). */
function NeckAccessory({ id }: { id: string | undefined }) {
  if (id !== 'acc-bell') return null;
  return (
    <g>
      <path d="M56 136q44 14 88 0" fill="none" stroke="#c3352b" strokeWidth="7" strokeLinecap="round" />
      <circle cx="100" cy="146" r="8" fill="#c49a2c" stroke="#8f6f17" strokeWidth="2" />
      <path d="M96 148h8" stroke="#8f6f17" strokeWidth="2" />
    </g>
  );
}

/** Accessories worn on the head, drawn around (100, 62) and moved to each pet's head anchor. */
function HeadAccessory({ id }: { id: string | undefined }) {
  switch (id) {
    case 'acc-sakura-pin':
      return (
        <g transform="translate(62 64)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-8" rx="6" ry="9" fill="#f4b6c6" stroke="#b55a74" strokeWidth="1.5" transform={`rotate(${a})`} />
          ))}
          <circle r="3.5" fill="#c49a2c" />
        </g>
      );
    case 'acc-hachimaki':
      return (
        <g>
          <path d="M42 84q58-26 116 0l-2 12q-56-24-112 0z" fill="#fffcf5" stroke="#2a2622" strokeWidth="2.5" />
          <circle cx="100" cy="78" r="6" fill="#c3352b" />
          <path d="M156 90l18 8-4 6M156 92l14 16" stroke="#2a2622" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'acc-straw-hat':
      return (
        <g>
          <ellipse cx="100" cy="62" rx="70" ry="14" fill="#e2c37b" stroke="#8c6a2a" strokeWidth="3" />
          <path d="M66 60c2-22 66-22 68 0z" fill="#e8cc89" stroke="#8c6a2a" strokeWidth="3" />
          <path d="M67 56c20 6 46 6 66 0" stroke="#c3352b" strokeWidth="5" fill="none" />
        </g>
      );
    case 'acc-leaf-crown':
      return (
        <g fill="#6e9a4a" stroke="#3f5729" strokeWidth="2">
          {[-48, -24, 0, 24, 48].map((dx, i) => (
            <path key={dx} d={`M${100 + dx} ${66 - (i === 2 ? 8 : Math.abs(dx) / 8)}c-6-10-2-20 6-24 4 10 2 18-6 24z`} />
          ))}
        </g>
      );
    case 'acc-fox-mask':
      return (
        <g transform="translate(140 66) rotate(20)">
          <path d="M-22 -6 -16 -30 -4 -14h8l12-16 6 24c0 18-10 28-22 28s-22-10-22-28z" fill="#fffcf5" stroke="#2a2622" strokeWidth="2.5" />
          <path d="M-14 0l8 3M14 0l-8 3" stroke="#c3352b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="0" cy="14" r="3" fill="#2a2622" />
        </g>
      );
    default:
      return null;
  }
}

/** What a feeling looks like around the pet: tears, laughter, a jolt of surprise, hearts. */
function MoodEffects({ mood, eyes }: { mood: CompanionMood; eyes: { lx: number; rx: number; y: number } }) {
  switch (mood) {
    case 'cry':
      return (
        <g className="mood-fx mood-tears" fill="#7fb3e6" stroke="#2f4a6d" strokeWidth="1.2">
          {[eyes.lx - 6, eyes.rx + 6].map((x, i) =>
            [0, 1].map((k) => (
              <path key={`${i}-${k}`} d={`M${x} ${eyes.y + 6}q-5 8 0 12q5 -4 0 -12z`} style={{ animationDelay: `${k * 0.45 + i * 0.2}s` }} />
            )),
          )}
        </g>
      );
    case 'laugh':
      return (
        <g className="mood-fx mood-laugh" stroke="#2a2622" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M28 52l-12-6M24 68l-14 0M30 84l-12 6" />
          <path d="M172 52l12-6M176 68l14 0M170 84l12 6" />
        </g>
      );
    case 'surprised':
      return (
        <g className="mood-fx mood-surprise" fill="#c3352b">
          <rect x="168" y="14" width="9" height="28" rx="4" />
          <circle cx="172.5" cy="52" r="5" />
        </g>
      );
    case 'love':
      return (
        <g className="mood-fx mood-hearts" fill="#e2556a">
          {[
            [40, 40, 0],
            [160, 30, 0.35],
            [150, 70, 0.7],
          ].map(([x, y, d], i) => (
            <path key={i} d={`M${x} ${y! + 8}c-12 -7 -8 -16 0 -9c8 -7 12 2 0 9z`} style={{ animationDelay: `${d}s` }} />
          ))}
        </g>
      );
    case 'sleepy':
      return (
        <g className="mood-fx mood-zzz" fill="#2f4a6d" fontFamily="var(--font-ui)" fontWeight="700">
          <text x="150" y="40" fontSize="20">z</text>
          <text x="164" y="24" fontSize="14" style={{ animationDelay: '0.6s' }}>z</text>
        </g>
      );
    default:
      return null;
  }
}
