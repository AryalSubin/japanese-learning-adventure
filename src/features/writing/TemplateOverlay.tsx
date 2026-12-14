import { getStrokeTemplates, STROKE_VIEWBOX } from './recognition/templates';

/**
 * Guide drawn under the canvas for tracing: the faded character, a numbered
 * start dot for each stroke, and a small arrow showing its direction.
 * `highlight` emphasises the stroke the learner should draw next.
 */
export function TemplateOverlay({ character, highlight, showGuide }: { character: string; highlight?: number; showGuide: boolean }) {
  const strokes = getStrokeTemplates(character);
  if (!strokes) return null;
  const V = STROKE_VIEWBOX;
  return (
    <svg className="template-overlay" viewBox={`0 0 ${V} ${V}`} aria-hidden="true">
      {showGuide && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((s, i) => (
            <path key={i} d={s.d} stroke={i === highlight ? '#e9b9a8' : '#e8dfcd'} strokeWidth={i === highlight ? 8 : 7} />
          ))}
        </g>
      )}
      {showGuide &&
        strokes.map((s, i) => {
          const pts = s.points;
          const a = pts[Math.min(3, pts.length - 1)]!;
          const b = pts[Math.min(6, pts.length - 1)]!;
          const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
          const [sx, sy] = pts[0]!;
          const active = highlight === undefined || i === highlight;
          return (
            <g key={i} opacity={active ? 1 : 0.45}>
              <g transform={`translate(${a[0] * V} ${a[1] * V}) rotate(${angle})`}>
                <path d="M2 -3 L7 0 L2 3" fill="none" stroke="#c3352b" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <g transform={`translate(${sx * V} ${sy * V})`}>
                <circle r="5" fill="#c3352b" />
                <text textAnchor="middle" dy="2.4" fontSize="7" fontWeight="700" fill="#fff" fontFamily="sans-serif">
                  {i + 1}
                </text>
              </g>
            </g>
          );
        })}
    </svg>
  );
}
