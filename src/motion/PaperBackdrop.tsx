import { useEffect, useState } from 'react';
import { getStrokeTemplates, STROKE_VIEWBOX } from '../features/writing/recognition/templates';
import './paper.css';

/**
 * The page behind the pages: handmade paper with real kozo fibres, a
 * watercolour wash that bleeds in from the corners in each section's colours,
 * and the section's kana (the first sound of its word) brushed huge and faint
 * into the sheet, with the real KanjiVG strokes. Everything is
 * painted once onto canvases at load, then only cross-faded (opacity and
 * transform), so it costs nothing per frame.
 */

type Section = 'home' | 'learn' | 'practice' | 'read' | 'you';
const SECTIONS: { id: Section; glyph: string; a: string; b: string }[] = [
  { id: 'home', glyph: 'た', a: '#d9a63c', b: '#e7a3b4' },
  { id: 'learn', glyph: 'ま', a: '#e69aae', b: '#c3352b' },
  { id: 'practice', glyph: 'れ', a: '#7d9a55', b: '#d9a63c' },
  { id: 'read', glyph: 'よ', a: '#3f5f8a', b: '#e69aae' },
  { id: 'you', glyph: 'わ', a: '#c3352b', b: '#3f5f8a' },
];

/** Small seeded random, so the paper looks the same on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = [number, number, number];

/** Recursively splits each edge and pushes the midpoint out: the classic way to get a ragged, bleeding watercolour edge. */
function deform(pts: Pt[], depth: number, rand: () => number): Pt[] {
  if (depth === 0) return pts;
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1, v1] = pts[i]!;
    const [x2, y2, v2] = pts[(i + 1) % pts.length]!;
    const len = Math.hypot(x2 - x1, y2 - y1);
    const g = () => (rand() + rand() + rand() - 1.5) * 0.66;
    const v = (v1 + v2) / 2;
    out.push([x1, y1, v1], [(x1 + x2) / 2 + g() * len * v, (y1 + y2) / 2 + g() * len * v, v * (0.9 + rand() * 0.25)]);
  }
  return deform(out, depth - 1, rand);
}

function wash(color: string, seed: number, size = 520) {
  const rand = rng(seed);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  const cx = size / 2;
  const r = size * 0.3;
  const n = 11;
  const base = deform(
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [cx + Math.cos(a) * r, cx + Math.sin(a) * r, 0.4 + rand() * 0.9] as Pt;
    }),
    3,
    rand,
  );
  g.globalAlpha = 0.022;
  for (let layer = 0; layer < 34; layer++) {
    const pts = deform(base, 3, rand);
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  }
  return c.toDataURL('image/png');
}

function fibres(size = 420) {
  const rand = rng(7);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 20 + rand() ** 2 * 140;
    const a = rand() * Math.PI * 2;
    const bend = (rand() - 0.5) * len * 0.8;
    const ex = x + Math.cos(a) * len;
    const ey = y + Math.sin(a) * len;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo((x + ex) / 2 - Math.sin(a) * bend, (y + ey) / 2 + Math.cos(a) * bend, ex, ey);
    const light = rand() < 0.45;
    g.strokeStyle = light ? `rgb(255 255 255 / ${0.18 + rand() * 0.22})` : `rgb(110 86 58 / ${0.025 + rand() * 0.04})`;
    g.lineWidth = light ? 0.6 + rand() * 1.4 : 0.35 + rand() * 0.7;
    g.stroke();
  }
  // Inclusions: the odd fleck of bark left in the pulp.
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgb(92 70 44 / ${0.08 + rand() * 0.12})`;
    g.beginPath();
    g.ellipse(rand() * size, rand() * size, 0.6 + rand() * 1.6, 0.4 + rand(), rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  return c.toDataURL('image/png');
}

type Painted = { fibres: string; washes: Record<Section, [string, string]> };

export function PaperBackdrop() {
  const [painted, setPainted] = useState<Painted | null>(null);

  useEffect(() => {
    const paint = () => {
      const washes = {} as Painted['washes'];
      SECTIONS.forEach((s, i) => (washes[s.id] = [wash(s.a, 101 + i * 17), wash(s.b, 307 + i * 29)]));
      setPainted({ fibres: fibres(), washes });
    };
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1));
    const id = idle(paint);
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(id as number);
  }, []);

  return (
    <div className={`paper ${painted ? 'is-painted' : ''}`} aria-hidden="true">
      {painted && <div className="paper-fibres" style={{ backgroundImage: `url(${painted.fibres})` }} />}
      {SECTIONS.map((s, i) => (
        <div key={s.id} className="paper-section" data-for={s.id}>
          {painted && (
            <>
              <img className="paper-wash paper-wash-a" src={painted.washes[s.id][0]} alt="" />
              <img className="paper-wash paper-wash-b" src={painted.washes[s.id][1]} alt="" />
            </>
          )}
          <svg className="paper-glyph" viewBox={`0 0 ${STROKE_VIEWBOX} ${STROKE_VIEWBOX}`}>
            <filter id={`paper-bleed-${s.id}`}>
              <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed={i + 3} />
              <feDisplacementMap in="SourceGraphic" scale="3" />
            </filter>
            <g filter={`url(#paper-bleed-${s.id})`}>
              {(getStrokeTemplates(s.glyph) ?? []).map((st, j) => (
                <path key={j} d={st.d} />
              ))}
            </g>
          </svg>
        </div>
      ))}
    </div>
  );
}
