import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { getStrokeTemplates, STROKE_VIEWBOX } from './recognition/templates';
import './writing.css';
import { usePageRevealed } from '../../motion/InkCurtain';

interface Props {
  character: string;
  size?: number;
  /** Replays automatically after finishing. */
  loop?: boolean;
  showNumbers?: boolean;
}

const STROKE_SECONDS = 0.7;
const GAP_SECONDS = 0.25;

/**
 * Animated stroke order drawn from KanjiVG stroke paths. Each stroke is drawn
 * in order and direction, with numbered start points. With reduced motion,
 * the finished character is shown with numbers instead of animating.
 */
export function StrokeOrderAnimation({ character, size = 220, loop = false, showNumbers = true }: Props) {
  const revealed = usePageRevealed();
  const strokes = getStrokeTemplates(character);
  const reduced = useReducedMotion();
  const [run, setRun] = useState(0);
  const total = (strokes?.length ?? 0) * (STROKE_SECONDS + GAP_SECONDS);

  useEffect(() => {
    if (!loop || reduced || !strokes) return;
    const t = setTimeout(() => setRun((r) => r + 1), (total + 1.6) * 1000);
    return () => clearTimeout(t);
  }, [loop, reduced, run, total, strokes]);

  if (!strokes) {
    return <p className="text-soft small">Stroke order isn't available for this character.</p>;
  }

  return (
    <div className="stroke-anim">
      <svg width={size} height={size} viewBox={`0 0 ${STROKE_VIEWBOX} ${STROKE_VIEWBOX}`} className="grid-square" role="img" aria-label={`Stroke order of ${character}: ${strokes.length} strokes`}>
        {/* Faint full character underneath */}
        <g fill="none" stroke="#e6dcc8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((s, i) => (
            <path key={i} d={s.d} />
          ))}
        </g>
        <g key={run} fill="none" stroke="#2a2622" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((s, i) =>
            reduced ? (
              <path key={i} d={s.d} />
            ) : (
              <motion.path
                key={i}
                d={s.d}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={revealed ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                transition={{
                  pathLength: { delay: i * (STROKE_SECONDS + GAP_SECONDS), duration: STROKE_SECONDS, ease: 'easeInOut' },
                  opacity: { delay: i * (STROKE_SECONDS + GAP_SECONDS), duration: 0.01 },
                }}
              />
            ),
          )}
        </g>
        {showNumbers &&
          strokes.map((s, i) => {
            const [x, y] = s.points[0]!;
            return (
              <g key={`n${i}`} transform={`translate(${x * STROKE_VIEWBOX} ${y * STROKE_VIEWBOX})`}>
                <circle r="5.5" fill="#c3352b" />
                <text textAnchor="middle" dy="2.6" fontSize="7.5" fontWeight="700" fill="#fff" fontFamily="sans-serif">
                  {i + 1}
                </text>
              </g>
            );
          })}
      </svg>
      {!reduced && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRun((r) => r + 1)}>
          Replay strokes
        </button>
      )}
    </div>
  );
}
