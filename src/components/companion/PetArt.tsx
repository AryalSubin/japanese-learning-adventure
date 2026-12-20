import type { ReactNode } from 'react';
import type { CompanionDefinition, PetArt } from '../../types/game';
import type { CompanionMood } from '../../stores/uiStore';

/**
 * Original pet illustrations, one per species, each with its own silhouette
 * (Shiba, fox, cat, rabbit, tanuki, koi, dragon, penguin, owl, panda,
 * capybara). All drawn in a 200×200 box with the ground at y≈188.
 *
 * `ANCHORS` tells accessories where the head, eyes and neck are, so the same
 * hats, glasses and scarves fit every pet.
 */

export interface PetAnchors {
  /** Top of the head, where hats sit; `s` scales the hat. */
  head: { x: number; y: number; s: number };
  eyes: { lx: number; rx: number; y: number };
  /** Base of the neck, for scarves, bells and outfits. */
  neck: { x: number; y: number; w: number };
}

export const ANCHORS: Record<PetArt, PetAnchors> = {
  shiba: { head: { x: 100, y: 52, s: 1 }, eyes: { lx: 84, rx: 116, y: 90 }, neck: { x: 100, y: 120, w: 64 } },
  cat: { head: { x: 100, y: 56, s: 0.9 }, eyes: { lx: 85, rx: 115, y: 88 }, neck: { x: 100, y: 118, w: 52 } },
  fox: { head: { x: 100, y: 56, s: 0.95 }, eyes: { lx: 84, rx: 116, y: 86 }, neck: { x: 100, y: 118, w: 54 } },
  rabbit: { head: { x: 100, y: 64, s: 0.85 }, eyes: { lx: 86, rx: 114, y: 98 }, neck: { x: 100, y: 128, w: 56 } },
  tanuki: { head: { x: 100, y: 50, s: 1 }, eyes: { lx: 84, rx: 116, y: 84 }, neck: { x: 100, y: 112, w: 70 } },
  koi: { head: { x: 100, y: 40, s: 0.85 }, eyes: { lx: 86, rx: 114, y: 70 }, neck: { x: 100, y: 98, w: 56 } },
  dragon: { head: { x: 100, y: 50, s: 0.95 }, eyes: { lx: 84, rx: 116, y: 84 }, neck: { x: 100, y: 120, w: 60 } },
  penguin: { head: { x: 100, y: 58, s: 0.9 }, eyes: { lx: 86, rx: 114, y: 92 }, neck: { x: 100, y: 122, w: 72 } },
  owl: { head: { x: 100, y: 58, s: 1 }, eyes: { lx: 80, rx: 120, y: 96 }, neck: { x: 100, y: 130, w: 70 } },
  panda: { head: { x: 100, y: 46, s: 1 }, eyes: { lx: 82, rx: 118, y: 86 }, neck: { x: 100, y: 122, w: 66 } },
  capybara: { head: { x: 100, y: 46, s: 1.05 }, eyes: { lx: 78, rx: 122, y: 78 }, neck: { x: 100, y: 132, w: 92 } },
};

const INK = '#2a2622';

interface ArtProps {
  def: CompanionDefinition;
  mood: CompanionMood;
}

/** Eyes shared by most pets: round with a highlight; arcs when happy; lines when sleepy. */
function Eyes({ lx, rx, y, r = 7, mood, lidded = false, color = INK }: { lx: number; rx: number; y: number; r?: number; mood: CompanionMood; lidded?: boolean; color?: string }) {
  if (mood === 'laugh') {
    // Squeezed shut with laughter: > <
    return (
      <g fill="none" stroke={color} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${lx - r} ${y - r * 0.8}l${r * 1.6} ${r * 0.8}l${-r * 1.6} ${r * 0.8}`} />
        <path d={`M${rx + r} ${y - r * 0.8}l${-r * 1.6} ${r * 0.8}l${r * 1.6} ${r * 0.8}`} />
      </g>
    );
  }
  if (mood === 'cry') {
    // Screwed-up, downturned eyes.
    const d = (x: number) => `M${x - r} ${y + 2}q${r} -${r * 1.2} ${r * 2} 0`;
    return (
      <g fill="none" stroke={color} strokeWidth="3.6" strokeLinecap="round">
        <path d={d(lx)} transform={`rotate(-12 ${lx} ${y})`} />
        <path d={d(rx)} transform={`rotate(12 ${rx} ${y})`} />
      </g>
    );
  }
  if (mood === 'love') {
    const heart = (x: number) => `M${x} ${y + r}c-${r * 2} -${r * 1.2} -${r * 1.4} -${r * 2.6} 0 -${r * 1.4}c${r * 1.4} -${r * 1.2} ${r * 2} ${r * 0.2} 0 ${r * 1.4}z`;
    return (
      <g fill="#e2556a" stroke={INK} strokeWidth="1.6">
        <path d={heart(lx)} />
        <path d={heart(rx)} />
      </g>
    );
  }
  if (mood === 'cheer' || mood === 'sleepy') {
    const d = mood === 'cheer' ? (x: number) => `M${x - r} ${y + 1}q${r} -${r * 1.4} ${r * 2} 0` : (x: number) => `M${x - r} ${y}q${r} ${r * 0.8} ${r * 2} 0`;
    return (
      <g fill="none" stroke={color} strokeWidth="3.6" strokeLinecap="round">
        <path d={d(lx)} />
        <path d={d(rx)} />
      </g>
    );
  }
  const ry = mood === 'happy' ? r * 0.8 : mood === 'surprised' ? r * 1.55 : r * 1.2;
  return (
    <g className="pet-eyes">
      <ellipse cx={lx} cy={y} rx={r} ry={ry} fill={color} />
      <ellipse cx={rx} cy={y} rx={r} ry={ry} fill={color} />
      <circle cx={lx + r * 0.35} cy={y - r * 0.5} r={r * 0.36} fill="#fff" />
      <circle cx={rx + r * 0.35} cy={y - r * 0.5} r={r * 0.36} fill="#fff" />
      {lidded && mood === 'idle' && (
        <g fill="currentColor" className="pet-lids">
          <path d={`M${lx - r - 1} ${y - ry - 1}h${r * 2 + 2}v${ry * 0.9}h-${r * 2 + 2}z`} />
          <path d={`M${rx - r - 1} ${y - ry - 1}h${r * 2 + 2}v${ry * 0.9}h-${r * 2 + 2}z`} />
        </g>
      )}
    </g>
  );
}

function Mouth({ x, y, mood, w = 8, cat = false }: { x: number; y: number; mood: CompanionMood; w?: number; cat?: boolean }) {
  switch (mood) {
    case 'happy':
    case 'cheer':
      return <path d={`M${x - w} ${y}q${w} ${w * 1.6} ${w * 2} 0z`} fill="#c3352b" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />;
    case 'laugh':
      // Wide open "D" laugh.
      return <path d={`M${x - w * 1.3} ${y - 1}h${w * 2.6}q0 ${w * 2.2} -${w * 1.3} ${w * 2.2}q-${w * 1.3} 0 -${w * 1.3} -${w * 2.2}z`} fill="#c3352b" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />;
    case 'surprised':
      return <ellipse cx={x} cy={y + 4} rx={w * 0.6} ry={w * 0.85} fill={INK} />;
    case 'love':
      return <path d={`M${x - w} ${y}q${w} ${w * 1.4} ${w * 2} 0`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />;
    case 'cry':
      return <path d={`M${x - w} ${y + 6}q${w * 0.5} -${w * 1.1} ${w} -${w * 0.3}q${w * 0.5} -${w * 0.8} ${w} ${w * 0.3}`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />;
    case 'sad':
      return <path d={`M${x - w * 0.8} ${y + 5}q${w * 0.8} -${w * 0.9} ${w * 1.6} 0`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />;
    case 'thinking':
      return <ellipse cx={x + 2} cy={y + 3} rx="3" ry="4" fill={INK} />;
    case 'sleepy':
      return <path d={`M${x - 4} ${y + 3}h8`} stroke={INK} strokeWidth="3" strokeLinecap="round" />;
    default:
      return cat ? (
        <path d={`M${x - w} ${y}q${w / 2} ${w * 0.8} ${w} 0q${w / 2} ${w * 0.8} ${w} 0`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      ) : (
        <path d={`M${x - w * 0.8} ${y}q${w * 0.8} ${w} ${w * 1.6} 0`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      );
  }
}

function Cheeks({ lx, rx, y, mood }: { lx: number; rx: number; y: number; mood: CompanionMood }) {
  const o = mood === 'happy' || mood === 'cheer' || mood === 'laugh' || mood === 'love' ? 0.85 : 0.45;
  return (
    <g fill="#f2a3b5" opacity={o}>
      <ellipse cx={lx} cy={y} rx="8" ry="5" />
      <ellipse cx={rx} cy={y} rx="8" ry="5" />
    </g>
  );
}

const sw = { strokeWidth: 3.2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function Shiba({ def, mood }: ArtProps) {
  const { body, belly, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <g className="pet-tail" style={{ transformOrigin: '138px 150px' }}>
        <path d="M134 152c18-2 30-14 28-30-2-14-18-20-28-12-8 6-6 18 4 18 6 0 8-6 4-9" fill={body} {...s} />
        <path d="M150 116c-6-2-12 2-11 8" fill="none" stroke={belly} strokeWidth="5" strokeLinecap="round" />
      </g>
      <path d="M68 184c-6-30 2-60 32-64 30 4 38 34 32 64z" fill={body} {...s} />
      <path d="M86 124c-4 22 0 44 14 56 14-12 18-34 14-56-8 6-20 6-28 0z" fill={belly} />
      <ellipse cx="84" cy="182" rx="11" ry="7" fill={belly} {...s} />
      <ellipse cx="116" cy="182" rx="11" ry="7" fill={belly} {...s} />
      <path d="M62 66 70 30l26 22zM138 66 130 30l-26 22z" fill={body} {...s} />
      <path d="M70 58 73 40l12 10zM130 58l-3-18-12 10z" fill={belly} />
      <path d="M100 52c30 0 48 18 48 40 0 22-20 36-48 36s-48-14-48-36c0-22 18-40 48-40z" fill={body} {...s} />
      <path d="M58 98c8 18 24 26 42 26s34-8 42-26c-10 6-20 4-26-2-6 6-26 6-32 0-6 6-16 8-26 2z" fill={belly} />
      <ellipse cx="82" cy="76" rx="5" ry="3.5" fill={belly} />
      <ellipse cx="118" cy="76" rx="5" ry="3.5" fill={belly} />
      <Eyes lx={84} rx={116} y={90} mood={mood} r={6.5} />
      <ellipse cx="100" cy="101" rx="6" ry="4.5" fill={INK} />
      <Mouth x={100} y={108} mood={mood} w={7} />
      <Cheeks lx={72} rx={128} y={104} mood={mood} />
    </g>
  );
}

function Cat({ def, mood }: ArtProps) {
  const { body, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <g className="pet-tail" style={{ transformOrigin: '70px 176px' }}>
        <path d="M72 178c-26 0-36-22-30-46 4-14 14-24 10-38" fill="none" stroke={outline} strokeWidth="15" strokeLinecap="round" />
        <path d="M72 178c-26 0-36-22-30-46 4-14 14-24 10-38" fill="none" stroke={body} strokeWidth="9" strokeLinecap="round" />
        <path d="M46 128c2-10 6-18 6-30" fill="none" stroke={accent} strokeWidth="9" strokeLinecap="round" />
      </g>
      <path d="M76 184c-6-26-2-56 24-62 26 6 30 36 24 62z" fill={body} {...s} />
      <path d="M78 150c6-4 14-2 16 6-6 6-14 6-18 0z" fill={accent} opacity="0.85" />
      <path d="M118 166c-6-2-10 4-6 10 6 2 10-2 8-8z" fill="#3b312b" opacity="0.8" />
      <ellipse cx="88" cy="183" rx="9" ry="6" fill={body} {...s} />
      <ellipse cx="112" cy="183" rx="9" ry="6" fill={body} {...s} />
      <path d="M62 74 64 26l30 30zM138 74l-2-48-30 30z" fill={body} {...s} />
      <path d="M64 64 66 38l16 16z" fill={accent} />
      <path d="M136 64l-2-26-16 16z" fill="#3b312b" opacity="0.85" />
      <path d="M100 54c28 0 44 16 44 36 0 20-18 32-44 32s-44-12-44-32c0-20 16-36 44-36z" fill={body} {...s} />
      <path d="M58 82c4-14 14-24 28-26-2 10-10 22-28 26z" fill={accent} opacity="0.9" />
      <g style={{ color: body }}>
        <Eyes lx={85} rx={115} y={88} mood={mood} r={6} lidded />
      </g>
      <path d="M97 98h6l-3 4z" fill="#e88aa2" stroke={outline} strokeWidth="1.5" strokeLinejoin="round" />
      <Mouth x={100} y={104} mood={mood} w={5} cat />
      <g stroke={outline} strokeWidth="1.8" strokeLinecap="round" opacity="0.7">
        <path d="M70 98H52M70 104l-16 4M130 98h18M130 104l16 4" />
      </g>
      <Cheeks lx={72} rx={128} y={102} mood={mood} />
    </g>
  );
}

function Fox({ def, mood }: ArtProps) {
  const { body, belly, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <g className="pet-tail" style={{ transformOrigin: '130px 170px' }}>
        <path d="M120 180c30 4 54-10 56-36 2-22-12-40-28-40 4 18-4 34-22 44-10 6-14 18-6 32z" fill={body} {...s} />
        <path d="M150 104c10 0 22 10 24 26-8-4-16-10-20-20z" fill={belly} {...s} />
      </g>
      <path d="M74 184c-4-28 2-56 26-62 24 6 30 34 26 62z" fill={body} {...s} />
      <path d="M88 126c-2 20 2 38 12 50 10-12 14-30 12-50-8 4-16 4-24 0z" fill={belly} />
      <ellipse cx="86" cy="183" rx="9" ry="6" fill={accent} {...s} />
      <ellipse cx="114" cy="183" rx="9" ry="6" fill={accent} {...s} />
      <path d="M60 70 62 18l34 34zM140 70l-2-52-34 34z" fill={body} {...s} />
      <path d="M62 30 63 18l12 12zM138 30l-1-12-12 12z" fill={accent} />
      <path d="M68 60 70 36l14 14zM132 60l-2-24-14 14z" fill={belly} />
      <path d="M52 86c4-24 22-36 48-36s44 12 48 36l-16 18c-10 10-20 16-32 16s-22-6-32-16z" fill={body} {...s} />
      <path d="M56 90c12 4 26 4 34 12 4 4 8 6 10 6s6-2 10-6c8-8 22-8 34-12l-14 16c-10 10-20 16-30 16s-20-6-30-16z" fill={belly} />
      <g>
        {mood === 'idle' || mood === 'thinking' ? (
          <g fill={INK}>
            <path d="M76 86q8-6 16 0q-8 4-16 0z" />
            <path d="M108 86q8-6 16 0q-8 4-16 0z" />
            <circle cx="88" cy="85" r="1.6" fill="#fff" />
            <circle cx="120" cy="85" r="1.6" fill="#fff" />
          </g>
        ) : (
          <Eyes lx={84} rx={116} y={86} mood={mood} r={6} />
        )}
      </g>
      <ellipse cx="100" cy="106" rx="5" ry="4" fill={INK} />
      <Mouth x={100} y={112} mood={mood} w={5} />
    </g>
  );
}

function Rabbit({ def, mood }: ArtProps) {
  const { body, belly, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <g className="pet-ears" style={{ transformOrigin: '100px 70px' }}>
        <path d="M76 70c-10-30-8-58 6-62 12-2 16 26 12 60z" fill={body} {...s} />
        <path d="M82 62c-4-20-4-40 2-44 6 0 8 20 6 42z" fill={accent} opacity="0.55" />
        <path d="M108 68c2-30 10-52 24-52 12 2 10 22-4 34l-8 20z" fill={body} {...s} />
        <path d="M114 58c2-18 8-32 16-34 4 4 0 14-8 22z" fill={accent} opacity="0.55" />
      </g>
      <circle cx="146" cy="170" r="10" fill={belly} {...s} />
      <ellipse cx="100" cy="156" rx="36" ry="30" fill={body} {...s} />
      <ellipse cx="100" cy="162" rx="22" ry="18" fill={belly} />
      <ellipse cx="80" cy="184" rx="14" ry="6" fill={body} {...s} />
      <ellipse cx="120" cy="184" rx="14" ry="6" fill={body} {...s} />
      <circle cx="100" cy="98" r="38" fill={body} {...s} />
      <Eyes lx={86} rx={114} y={98} mood={mood} r={5.5} />
      <path d="M96 108h8l-4 4z" fill="#e88aa2" />
      <Mouth x={100} y={114} mood={mood} w={4} cat />
      <Cheeks lx={76} rx={124} y={110} mood={mood} />
    </g>
  );
}

function Tanuki({ def, mood }: ArtProps) {
  const { body, belly, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <g className="pet-tail" style={{ transformOrigin: '140px 166px' }}>
        <path d="M136 172c22 4 38-8 40-26 2-14-8-22-18-18-2 14-10 26-26 30z" fill={body} {...s} />
        <path d="M160 132c4 4 6 10 4 16M150 150c4 4 6 10 2 16" stroke={accent} strokeWidth="6" strokeLinecap="round" fill="none" />
      </g>
      <ellipse cx="100" cy="146" rx="50" ry="42" fill={body} {...s} />
      <ellipse cx="100" cy="152" rx="32" ry="28" fill={belly} />
      <ellipse cx="78" cy="186" rx="14" ry="6" fill={accent} {...s} />
      <ellipse cx="122" cy="186" rx="14" ry="6" fill={accent} {...s} />
      <circle cx="66" cy="58" r="12" fill={accent} {...s} />
      <circle cx="134" cy="58" r="12" fill={accent} {...s} />
      <ellipse cx="100" cy="84" rx="46" ry="36" fill={body} {...s} />
      <path d="M58 86c6-10 18-14 30-8 4 4 4 12 0 16-10 6-26 4-30-8zM142 86c-6-10-18-14-30-8-4 4-4 12 0 16 10 6 26 4 30-8z" fill={accent} />
      <ellipse cx="100" cy="104" rx="20" ry="13" fill={belly} />
      <Eyes lx={84} rx={116} y={84} mood={mood} r={5} color="#fff8ec" />
      {mood !== 'cheer' && mood !== 'sleepy' && (
        <g fill={INK}>
          <circle cx="84" cy="85" r="3.2" />
          <circle cx="116" cy="85" r="3.2" />
        </g>
      )}
      <ellipse cx="100" cy="99" rx="5.5" ry="4" fill={INK} />
      <Mouth x={100} y={107} mood={mood} w={5} />
      <g transform="translate(112 44) rotate(25)">
        <path d="M0 0c-8-12-2-24 10-26 4 12-2 22-10 26z" fill="#6e9a4a" stroke="#3f5729" strokeWidth="2" />
        <path d="M0 0c3-8 6-16 10-26" stroke="#3f5729" strokeWidth="1.5" fill="none" />
      </g>
    </g>
  );
}

function Koi({ def, mood }: ArtProps) {
  const { body, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <ellipse cx="100" cy="184" rx="44" ry="6" fill="none" stroke="#9fc3d6" strokeWidth="2.5" opacity="0.8" />
      <g className="pet-tail" style={{ transformOrigin: '118px 160px' }}>
        <path d="M116 150c10 10 30 12 40 4-2 12-8 22-18 26 8 6 10 12 8 18-14-2-26-12-32-28z" fill={accent} {...s} opacity="0.95" />
      </g>
      <path d="M100 36c30 0 44 24 40 54-4 30-16 56-24 72-6 12-20 12-26 0-8-16-26-42-30-72-4-30 10-54 40-54z" fill={body} {...s} />
      <path d="M78 46c10-6 22-8 34-2-4 10-18 14-34 2zM114 100c10 2 18 10 18 20-10 0-18-8-18-20zM72 112c8 2 14 8 14 18-8-2-14-8-14-18z" fill={accent} />
      <path d="M100 30c6 8 10 20 8 34" fill="none" stroke={outline} strokeWidth="3" />
      <path d="M60 92c-14 0-22 10-22 22 12 0 20-8 24-16zM140 92c14 0 22 10 22 22-12 0-20-8-24-16z" fill={accent} {...s} opacity="0.9" />
      <Eyes lx={86} rx={114} y={70} mood={mood} r={6} />
      <ellipse cx="100" cy="88" rx="7" ry={mood === 'happy' || mood === 'cheer' ? 6 : 4} fill="#c3352b" stroke={outline} strokeWidth="2" />
      <path d="M92 88c-8 2-14 8-14 16M108 88c8 2 14 8 14 16" fill="none" stroke={outline} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

function Dragon({ def, mood }: ArtProps) {
  const { body, belly, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <path d="M62 120c-22-16-38-10-46 4 12-2 18 2 20 10 8-6 16-4 20 4 4-8 8-14 6-18zM138 120c22-16 38-10 46 4-12-2-18 2-20 10-8-6-16-4-20 4-4-8-8-14-6-18z" fill={accent} {...s} opacity="0.95" />
      <g className="pet-tail" style={{ transformOrigin: '120px 176px' }}>
        <path d="M118 178c24 6 46-2 54-20 4-10 0-18-8-18 0 12-10 22-30 26z" fill={body} {...s} />
        <path d="M150 150l6-10 4 12zM164 140l8-6 0 12z" fill={accent} {...s} />
      </g>
      <path d="M70 184c-6-28 2-58 30-62 28 4 36 34 30 62z" fill={body} {...s} />
      <path d="M88 128c-4 20 0 38 12 50 12-12 16-30 12-50-8 4-16 4-24 0z" fill={belly} />
      <path d="M90 142h20M89 154h22M91 166h18" stroke={outline} strokeWidth="1.6" opacity="0.4" />
      <ellipse cx="84" cy="183" rx="10" ry="6" fill={body} {...s} />
      <ellipse cx="116" cy="183" rx="10" ry="6" fill={body} {...s} />
      <path d="M70 58c-6-16-2-30 6-36 0 14 6 22 12 28zM130 58c6-16 2-30-6-36 0 14-6 22-12 28z" fill={accent} {...s} />
      <path d="M100 50c28 0 46 18 46 40 0 22-20 34-46 34s-46-12-46-34c0-22 18-40 46-40z" fill={body} {...s} />
      <path d="M96 50l4-10 4 10zM88 52l2-8 5 7zM106 51l5-7 2 8z" fill={accent} {...s} strokeWidth="2" />
      <ellipse cx="100" cy="104" rx="26" ry="15" fill={belly} stroke={outline} strokeWidth="2.4" />
      <circle cx="92" cy="102" r="2.4" fill={INK} />
      <circle cx="108" cy="102" r="2.4" fill={INK} />
      <Eyes lx={84} rx={116} y={84} mood={mood} r={6} />
      <Mouth x={100} y={110} mood={mood} w={6} />
    </g>
  );
}

function Penguin({ def, mood }: ArtProps) {
  const { body, belly, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <g className="pet-flippers">
        <path d="M58 118c-16 10-22 28-18 40 10-4 18-14 22-26z" fill={body} {...s} />
        <path d="M142 118c16 10 22 28 18 40-10-4-18-14-22-26z" fill={body} {...s} />
      </g>
      <path d="M100 54c30 0 48 30 48 70 0 36-20 60-48 60s-48-24-48-60c0-40 18-70 48-70z" fill={body} {...s} />
      <path d="M100 76c-14-8-34-2-34 18 0 10 4 18 8 22-6 12-8 24-4 38 6 16 18 24 30 24s24-8 30-24c4-14 2-26-4-38 4-4 8-12 8-22 0-20-20-26-34-18z" fill={belly} />
      <ellipse cx="86" cy="186" rx="13" ry="5" fill={accent} {...s} />
      <ellipse cx="114" cy="186" rx="13" ry="5" fill={accent} {...s} />
      <Eyes lx={86} rx={114} y={92} mood={mood} r={5.5} />
      <path d="M92 102h16l-8 9z" fill={accent} stroke={outline} strokeWidth="2.4" strokeLinejoin="round" />
      {(mood === 'happy' || mood === 'cheer') && <path d="M94 110q6 6 12 0" fill="none" stroke={outline} strokeWidth="2.4" strokeLinecap="round" />}
      <Cheeks lx={74} rx={126} y={104} mood={mood} />
    </g>
  );
}

function Owl({ def, mood }: ArtProps) {
  const { body, belly, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  const closed = mood === 'cheer' || mood === 'sleepy';
  return (
    <g>
      <path d="M100 56c34 0 52 30 52 66 0 38-22 62-52 62s-52-24-52-62c0-36 18-66 52-66z" fill={body} {...s} />
      <path d="M62 66 56 36l24 20zM138 66l6-30-24 20z" fill={body} {...s} />
      <path d="M52 120c-4 24 4 44 18 54 4-20 2-40-6-56zM148 120c4 24-4 44-18 54-4-20-2-40 6-56z" fill="#7d5f45" {...s} />
      <ellipse cx="100" cy="150" rx="30" ry="30" fill={belly} />
      <path d="M88 140l6 6 6-6 6 6 6-6M86 156l7 6 7-6 7 6 7-6" fill="none" stroke={body} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="80" cy="96" r="20" fill={belly} stroke={outline} strokeWidth="2.6" />
      <circle cx="120" cy="96" r="20" fill={belly} stroke={outline} strokeWidth="2.6" />
      {closed ? (
        <Eyes lx={80} rx={120} y={96} mood={mood} r={9} />
      ) : (
        <g className="pet-eyes">
          <circle cx="80" cy="96" r="11" fill={accent} />
          <circle cx="120" cy="96" r="11" fill={accent} />
          <circle cx="80" cy="96" r={mood === 'thinking' ? 5 : 7} fill={INK} />
          <circle cx="120" cy="96" r={mood === 'thinking' ? 5 : 7} fill={INK} />
          <circle cx="83" cy="92" r="2.6" fill="#fff" />
          <circle cx="123" cy="92" r="2.6" fill="#fff" />
        </g>
      )}
      <path d="M94 108h12l-6 12z" fill={accent} stroke={outline} strokeWidth="2.4" strokeLinejoin="round" />
      <g fill={accent} stroke={outline} strokeWidth="2">
        <path d="M84 182l-4 6M90 182v7M96 182l4 6M104 182l-4 6M110 182v7M116 182l4 6" />
      </g>
    </g>
  );
}

function Panda({ def, mood }: ArtProps) {
  const { body, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <ellipse cx="100" cy="148" rx="44" ry="38" fill={body} {...s} />
      <path d="M58 134c-10 10-10 28 2 34 10-4 14-18 10-30zM142 134c10 10 10 28-2 34-10-4-14-18-10-30z" fill={accent} {...s} />
      <ellipse cx="78" cy="182" rx="15" ry="9" fill={accent} {...s} />
      <ellipse cx="122" cy="182" rx="15" ry="9" fill={accent} {...s} />
      <g transform="translate(148 120) rotate(-18)">
        <rect x="-4" y="-34" width="8" height="64" rx="3" fill="#7da453" stroke="#3f5729" strokeWidth="2" />
        <path d="M-4 -14h8M-4 8h8" stroke="#3f5729" strokeWidth="2" />
        <path d="M4 -26c10-6 16-4 20 2-8 2-14 2-20-2z" fill="#9cc46d" stroke="#3f5729" strokeWidth="1.6" />
      </g>
      <circle cx="62" cy="54" r="14" fill={accent} {...s} />
      <circle cx="138" cy="54" r="14" fill={accent} {...s} />
      <circle cx="100" cy="86" r="44" fill={body} {...s} />
      <ellipse cx="80" cy="88" rx="12" ry="15" fill={accent} transform="rotate(25 80 88)" />
      <ellipse cx="120" cy="88" rx="12" ry="15" fill={accent} transform="rotate(-25 120 88)" />
      <Eyes lx={82} rx={118} y={86} mood={mood} r={4.5} color="#fff" />
      {mood !== 'cheer' && mood !== 'sleepy' && (
        <g fill={INK}>
          <circle cx="82" cy="87" r="2.6" />
          <circle cx="118" cy="87" r="2.6" />
        </g>
      )}
      <ellipse cx="100" cy="102" rx="6" ry="4.5" fill={INK} />
      <Mouth x={100} y={109} mood={mood} w={6} />
      <Cheeks lx={70} rx={130} y={106} mood={mood} />
    </g>
  );
}

function Capybara({ def, mood }: ArtProps) {
  const { body, belly, accent, outline } = def.palette;
  const s = { ...sw, stroke: outline };
  return (
    <g>
      <path d="M30 186c-4-30 10-56 40-62h60c30 6 44 32 40 62z" fill={body} {...s} />
      <path d="M66 186c-2-12 0-22 6-28M134 186c2-12 0-22-6-28" fill="none" stroke={outline} strokeWidth="2.4" opacity="0.5" />
      <rect x="54" y="52" width="92" height="84" rx="34" fill={body} {...s} />
      <ellipse cx="62" cy="58" rx="9" ry="7" fill={belly} {...s} />
      <ellipse cx="138" cy="58" rx="9" ry="7" fill={belly} {...s} />
      <rect x="72" y="96" width="56" height="36" rx="18" fill={belly} stroke={outline} strokeWidth="2.6" />
      <ellipse cx="90" cy="106" rx="4" ry="3" fill={INK} />
      <ellipse cx="110" cy="106" rx="4" ry="3" fill={INK} />
      {mood === 'idle' ? (
        <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
          <path d="M72 80q6 3 12 0M116 80q6 3 12 0" />
        </g>
      ) : (
        <Eyes lx={78} rx={122} y={78} mood={mood} r={4.5} />
      )}
      <Mouth x={100} y={120} mood={mood} w={6} />
      <g transform="translate(100 44)">
        <circle r="14" fill={accent} stroke="#b88a10" strokeWidth="2.6" />
        <circle cx="-4" cy="-4" r="3" fill="#fff6c9" opacity="0.8" />
        <path d="M2 -14c6-8 14-8 18-4-6 4-12 6-18 4z" fill="#7da453" stroke="#3f5729" strokeWidth="1.6" />
      </g>
    </g>
  );
}

const ART: Record<PetArt, (p: ArtProps) => ReactNode> = {
  shiba: Shiba,
  cat: Cat,
  fox: Fox,
  rabbit: Rabbit,
  tanuki: Tanuki,
  koi: Koi,
  dragon: Dragon,
  penguin: Penguin,
  owl: Owl,
  panda: Panda,
  capybara: Capybara,
};

export function PetBody({ def, mood }: ArtProps) {
  const Art = ART[def.art];
  return <Art def={def} mood={mood} />;
}
