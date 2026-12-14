import { motion } from 'motion/react';
import type { CompanionDefinition } from '../../types/game';
import { getCompanion, STARTER_COMPANION_ID } from '../../game/companions/definitions';
import type { CompanionMood } from '../../stores/uiStore';
import { companionMoods } from '../shared/motionPresets';
import './companion.css';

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
  const p = def.palette;
  const animate = still ? undefined : companionMoods[mood];

  return (
    <motion.svg
      className="companion-avatar"
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={title ?? `${def.name} the ${def.species.toLowerCase()}`}
      animate={animate}
      key={mood}
    >
      <ellipse cx="100" cy="186" rx="56" ry="8" fill="rgb(42 38 34 / 0.12)" />
      <Tail def={def} />
      <Ears def={def} />
      {/* Body */}
      <path
        d="M100 52c40 0 64 30 64 70 0 36-26 58-64 58s-64-22-64-58c0-40 24-70 64-70z"
        fill={p.body}
        stroke={p.outline}
        strokeWidth="3.5"
      />
      <ellipse cx="100" cy="146" rx="38" ry="28" fill={p.belly} opacity="0.9" />
      <Marking def={def} />
      <Outfit id={outfitId} />
      <Face def={def} mood={mood} hasGlasses={accessoryId === 'acc-glasses'} />
      <Accessory id={accessoryId} />
    </motion.svg>
  );
}

function Ears({ def }: { def: CompanionDefinition }) {
  const { body, accent, outline } = def.palette;
  const stroke = { stroke: outline, strokeWidth: 3.5, strokeLinejoin: 'round' as const };
  switch (def.ears) {
    case 'pointy':
      return (
        <g>
          <path d="M52 78 60 28l34 34z" fill={body} {...stroke} />
          <path d="M148 78 140 28l-34 34z" fill={body} {...stroke} />
          <path d="M62 66 65 42l16 16z" fill="#fff2e0" />
          <path d="M138 66 135 42l-16 16z" fill="#fff2e0" />
        </g>
      );
    case 'cat':
      return (
        <g>
          <path d="M56 80 62 40l28 22z" fill={body} {...stroke} />
          <path d="M144 80 138 40l-28 22z" fill={body} {...stroke} />
          <path d="M64 68 66 50l12 10z" fill={accent} opacity="0.35" />
          <path d="M136 68 134 50l-12 10z" fill="#e9a35b" opacity="0.8" />
        </g>
      );
    case 'round':
      return (
        <g>
          <circle cx="62" cy="64" r="17" fill={accent} {...stroke} />
          <circle cx="138" cy="64" r="17" fill={accent} {...stroke} />
        </g>
      );
    case 'long':
      return (
        <g>
          <ellipse cx="74" cy="34" rx="13" ry="34" fill={def.palette.body} {...stroke} transform="rotate(-10 74 34)" />
          <ellipse cx="126" cy="34" rx="13" ry="34" fill={def.palette.body} {...stroke} transform="rotate(10 126 34)" />
          <ellipse cx="74" cy="36" rx="6" ry="24" fill={accent} opacity="0.45" transform="rotate(-10 74 36)" />
          <ellipse cx="126" cy="36" rx="6" ry="24" fill={accent} opacity="0.45" transform="rotate(10 126 36)" />
        </g>
      );
    case 'horns':
      return (
        <g fill={accent} {...stroke}>
          <path d="M70 62c-6-12-4-26 6-34 0 12 4 20 10 26z" />
          <path d="M130 62c6-12 4-26-6-34 0 12-4 20-10 26z" />
        </g>
      );
    default:
      return null;
  }
}

function Tail({ def }: { def: CompanionDefinition }) {
  const { body, belly, accent, outline } = def.palette;
  const stroke = { stroke: outline, strokeWidth: 3.5, strokeLinejoin: 'round' as const };
  switch (def.tail) {
    case 'fluffy':
      return (
        <g>
          <path d="M150 150c26-6 40-30 34-56-2 18-14 26-30 28z" fill={def.marking === 'mask' ? '#6c5440' : body} {...stroke} />
          <path d="M176 104c6-6 8-12 8-10 2 12-2 22-8 28-2-6-2-12 0-18z" fill={def.marking === 'mask' ? '#3e3229' : belly} />
        </g>
      );
    case 'round':
      return <circle cx="160" cy="160" r="13" fill={belly} {...stroke} />;
    case 'thin':
      return (
        <g>
          <path d="M150 156c24 4 34-12 30-30" fill="none" stroke={outline} strokeWidth="11" strokeLinecap="round" />
          <path d="M150 156c24 4 34-12 30-30" fill="none" stroke={body} strokeWidth="6" strokeLinecap="round" />
          {def.ears === 'horns' && <path d="M174 120l12-6-2 14z" fill={accent} {...stroke} />}
        </g>
      );
    case 'fin':
      return <path d="M154 140c14-8 28-22 34-34-2 16 2 32 8 44-12-6-28-8-42-6z" fill={accent} {...stroke} />;
    default:
      return null;
  }
}

function Marking({ def }: { def: CompanionDefinition }) {
  const { accent } = def.palette;
  switch (def.marking) {
    case 'mask':
      return (
        <g fill="#3e3229" opacity="0.92">
          <path d="M58 104c6-14 26-14 34-2-6 10-26 14-34 2z" />
          <path d="M142 104c-6-14-26-14-34-2 6 10 26 14 34 2z" />
        </g>
      );
    case 'spots':
      return (
        <g>
          <path d="M126 62c14 2 26 12 30 26-12 2-26-4-32-14z" fill="#e9a35b" />
          <path d="M60 80c8-8 18-10 24-6-4 8-14 12-24 6z" fill="#3b312b" opacity="0.85" />
        </g>
      );
    case 'scales':
      return (
        <g fill="none" stroke={accent} strokeWidth="3" opacity="0.7">
          {def.tail === 'fin' ? (
            <>
              <path d="M70 70c14-10 34-8 44 2-14 8-32 8-44-2z" fill={accent} stroke="none" />
              <path d="M120 150c10-8 24-6 30 4-10 6-22 6-30-4z" fill={accent} stroke="none" />
            </>
          ) : (
            <>
              <path d="M84 162a8 8 0 0 1 16 0M100 162a8 8 0 0 1 16 0M92 150a8 8 0 0 1 16 0" />
            </>
          )}
        </g>
      );
    case 'leaf':
      return <path d="M100 52c-4-12 4-22 16-24-2 12-8 20-16 24z" fill="#56743a" />;
    default:
      return null;
  }
}

function Face({ def, mood, hasGlasses }: { def: CompanionDefinition; mood: CompanionMood; hasGlasses: boolean }) {
  const ink = def.marking === 'mask' ? '#1d1712' : '#2a2622';
  const eyesClosed = mood === 'sleepy' || mood === 'cheer';
  const cheek = def.marking === 'blush' ? 0.75 : 0.45;
  return (
    <g>
      {eyesClosed ? (
        <g fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round">
          <path d={mood === 'cheer' ? 'M68 108q8-10 16 0' : 'M68 108q8 6 16 0'} />
          <path d={mood === 'cheer' ? 'M116 108q8-10 16 0' : 'M116 108q8 6 16 0'} />
        </g>
      ) : (
        <g className="companion-eyes">
          <ellipse cx="76" cy="106" rx="7" ry={mood === 'happy' ? 7 : 9} fill={def.marking === 'mask' ? '#fff8ec' : ink} />
          <ellipse cx="124" cy="106" rx="7" ry={mood === 'happy' ? 7 : 9} fill={def.marking === 'mask' ? '#fff8ec' : ink} />
          {def.marking === 'mask' && (
            <>
              <circle cx="76" cy="107" r="4.5" fill={ink} />
              <circle cx="124" cy="107" r="4.5" fill={ink} />
            </>
          )}
          <circle cx="78.5" cy="102.5" r="2.4" fill="#fff" />
          <circle cx="126.5" cy="102.5" r="2.4" fill="#fff" />
        </g>
      )}
      <ellipse cx="62" cy="124" rx="10" ry="6" fill="#f2a3b5" opacity={cheek} />
      <ellipse cx="138" cy="124" rx="10" ry="6" fill="#f2a3b5" opacity={cheek} />
      <Mouth mood={mood} ink={ink} />
      {hasGlasses && (
        <g fill="rgb(255 255 255 / 0.25)" stroke="#2a2622" strokeWidth="3">
          <circle cx="76" cy="106" r="15" />
          <circle cx="124" cy="106" r="15" />
          <path d="M91 104q9-6 18 0" fill="none" />
        </g>
      )}
    </g>
  );
}

function Mouth({ mood, ink }: { mood: CompanionMood; ink: string }) {
  switch (mood) {
    case 'happy':
    case 'cheer':
      return <path d="M88 122q12 16 24 0z" fill="#c3352b" stroke={ink} strokeWidth="3" strokeLinejoin="round" />;
    case 'sad':
      return <path d="M90 130q10-8 20 0" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />;
    case 'thinking':
      return <ellipse cx="102" cy="126" rx="4" ry="5" fill={ink} />;
    case 'sleepy':
      return <path d="M94 126h12" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />;
    default:
      return <path d="M92 122q8 8 16 0" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />;
  }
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

function Accessory({ id }: { id: string | undefined }) {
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
    case 'acc-bell':
      return (
        <g>
          <path d="M56 136q44 14 88 0" fill="none" stroke="#c3352b" strokeWidth="7" strokeLinecap="round" />
          <circle cx="100" cy="146" r="8" fill="#c49a2c" stroke="#8f6f17" strokeWidth="2" />
          <path d="M96 148h8" stroke="#8f6f17" strokeWidth="2" />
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
