import { useId, useRef } from 'react';
import { getStrokeTemplates, STROKE_VIEWBOX } from '../features/writing/recognition/templates';
import { gsap, motionLevel, useGSAP } from './gsap';
import './ink.css';

interface Props {
  text: string;
  /** Height of each character in px. */
  size?: number;
  /** Seal pressed beside the word once it is written. */
  seal?: string;
  delay?: number;
}

/**
 * Writes a word with a brush, stroke by stroke, in the real stroke order and
 * direction (KanjiVG paths). Each stroke starts thin, swells as the brush
 * presses, and the pace eases like a hand. A red seal is then stamped beside
 * it. Reduced motion shows the finished word; minimal shows it instantly.
 */
export function InkWord({ text, size = 72, seal, delay = 0.25 }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const chars = [...text].map((ch) => ({ ch, strokes: getStrokeTemplates(ch) ?? [] }));
  const filterId = useId().replace(/:/g, '');

  useGSAP(
    () => {
      const level = motionLevel();
      const paths = gsap.utils.toArray<SVGPathElement>('.ink-stroke', root.current);
      const sealEl = root.current?.querySelector('.ink-seal');
      if (level === 'minimal') return;
      if (level === 'reduced') {
        gsap.fromTo([...paths, sealEl], { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: 0.02 });
        return;
      }
      const tl = gsap.timeline({ delay });
      paths.forEach((p) => {
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len, strokeWidth: 3.2 });
        // Longer strokes take a little longer, but never drag.
        const d = gsap.utils.clamp(0.16, 0.42, len / 260);
        tl.to(p, { strokeDashoffset: 0, duration: d, ease: 'power2.inOut' }, '>-0.02');
        tl.to(p, { strokeWidth: 6.2, duration: d * 0.7, ease: 'sine.out' }, '<');
      });
      if (sealEl) {
        tl.fromTo(sealEl, { opacity: 0, scale: 1.9, rotate: -24 }, { opacity: 1, scale: 0.92, rotate: -6, duration: 0.22, ease: 'power3.in' }, '+=0.12');
        tl.to(sealEl, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' });
        tl.fromTo('.ink-ripple', { scale: 0.6, opacity: 0.55 }, { scale: 2.1, opacity: 0, duration: 0.8, ease: 'expo.out', immediateRender: false }, '<');
        // The page takes the impact.
        tl.to(root.current, { y: 2, duration: 0.06, yoyo: true, repeat: 1, ease: 'power1.inOut' }, '<');
      }
    },
    { scope: root },
  );

  return (
    <div className="ink-word" ref={root} role="img" aria-label={text} lang="ja">
      {/* Ink soaking into paper: a faint, fixed roughness on every stroke edge. */}
      <svg className="ink-defs" aria-hidden="true">
        <filter id={filterId}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="2.2" />
        </filter>
      </svg>
      {chars.map(({ ch, strokes }, i) =>
        strokes.length ? (
          <svg key={i} width={size} height={size} viewBox={`0 0 ${STROKE_VIEWBOX} ${STROKE_VIEWBOX}`} aria-hidden="true">
            {strokes.map((s, j) => (
              <path key={j} className="ink-stroke" d={s.d} filter={`url(#${filterId})`} />
            ))}
          </svg>
        ) : (
          <span key={i} className="ink-fallback kana" style={{ fontSize: size * 0.8 }} aria-hidden="true">
            {ch}
          </span>
        ),
      )}
      {seal && (
        <span className="ink-seal-wrap" aria-hidden="true">
          <span className="ink-ripple" />
          <span className="ink-seal kana">{seal}</span>
        </span>
      )}
    </div>
  );
}
