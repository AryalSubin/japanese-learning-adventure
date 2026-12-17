import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { getStrokeTemplates, STROKE_VIEWBOX } from './recognition/templates';
import { Icon } from '../../components/shared/Icon';
import './writing.css';

interface Props {
  character: string;
  size?: number;
  /** Stroke indexes (0-based) to highlight, e.g. one component. */
  highlight?: ReadonlySet<number> | undefined;
  /** Start by playing the whole character once. */
  autoPlay?: boolean;
}

const STROKE_SECONDS = 0.6;
const GAP_MS = 220;

/**
 * Step-by-step stroke order: play, replay, previous/next stroke and show
 * complete. Strokes come from KanjiVG and are drawn in their real direction.
 */
export function StrokePlayer({ character, size = 240, highlight, autoPlay = true }: Props) {
  const strokes = getStrokeTemplates(character);
  const reduced = useReducedMotion();
  const total = strokes?.length ?? 0;
  const [shown, setShown] = useState(autoPlay && !reduced ? 0 : total);
  const [playing, setPlaying] = useState(autoPlay && !reduced);
  /** Index of the stroke currently being drawn with animation, if any. */
  const [animating, setAnimating] = useState<number | null>(null);
  const [run, setRun] = useState(0);

  // Reset when the character changes.
  useEffect(() => {
    setShown(autoPlay && !reduced ? 0 : total);
    setPlaying(autoPlay && !reduced);
    setAnimating(null);
  }, [character, total, autoPlay, reduced]);

  // Playback: draw the next stroke, wait, repeat.
  useEffect(() => {
    if (!playing) return;
    if (shown >= total) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(
      () => {
        setAnimating(shown);
        setShown((n) => n + 1);
      },
      shown === 0 ? 150 : STROKE_SECONDS * 1000 + GAP_MS,
    );
    return () => clearTimeout(t);
  }, [playing, shown, total]);

  if (!strokes) return <p className="text-soft small">Stroke order isn't available for this character.</p>;

  const play = () => {
    setRun((r) => r + 1);
    setShown(0);
    setAnimating(null);
    setPlaying(!reduced);
    if (reduced) setShown(total);
  };
  const step = (delta: number) => {
    setPlaying(false);
    setShown((n) => {
      const next = Math.max(0, Math.min(total, n + delta));
      setAnimating(delta > 0 && !reduced ? next - 1 : null);
      return next;
    });
  };
  const complete = () => {
    setPlaying(false);
    setAnimating(null);
    setShown(total);
  };

  return (
    <div className="stroke-player">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${STROKE_VIEWBOX} ${STROKE_VIEWBOX}`}
        className="grid-square stroke-svg"
        role="img"
        aria-label={`Stroke order of ${character}: showing ${shown} of ${total} strokes`}
      >
        <g fill="none" stroke="#e6dcc8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((s, i) => (
            <path key={i} d={s.d} />
          ))}
        </g>
        <g key={run} fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          {strokes.slice(0, shown).map((s, i) => {
            const color = highlight?.has(i) ? '#c3352b' : i === shown - 1 && shown < total ? '#2f4a6d' : '#2a2622';
            return i === animating ? (
              <motion.path
                key={`${i}-a`}
                d={s.d}
                stroke={color}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: STROKE_SECONDS, ease: 'easeInOut' }}
              />
            ) : (
              <path key={i} d={s.d} stroke={color} />
            );
          })}
          {shown === total &&
            highlight &&
            strokes.map((s, i) => (highlight.has(i) ? <path key={`h${i}`} d={s.d} stroke="#c3352b" /> : null))}
        </g>
        {strokes.slice(0, shown).map((s, i) => {
          const [x, y] = s.points[0]!;
          return (
            <g key={`n${i}`} transform={`translate(${x * STROKE_VIEWBOX} ${y * STROKE_VIEWBOX})`}>
              <circle r="5.5" fill={i === shown - 1 ? '#2f4a6d' : '#c3352b'} />
              <text textAnchor="middle" dy="2.6" fontSize="7.5" fontWeight="700" fill="#fff" fontFamily="sans-serif">
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="stroke-controls" role="group" aria-label="Stroke order controls">
        <button type="button" className="icon-btn" onClick={() => step(-1)} disabled={shown === 0} aria-label="Previous stroke">
          <Icon name="arrowLeft" size={18} />
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={play}>
          <Icon name={shown === total ? 'replay' : 'play'} size={16} /> {shown === total ? 'Replay' : playing ? 'Playing…' : 'Play'}
        </button>
        <button type="button" className="icon-btn" onClick={() => step(1)} disabled={shown === total} aria-label="Next stroke">
          <Icon name="arrowRight" size={18} />
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={complete} disabled={shown === total}>
          Show all
        </button>
      </div>
      <p className="small text-soft stroke-count" aria-live="polite">
        Stroke {shown} of {total}
      </p>
    </div>
  );
}
