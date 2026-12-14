import { useState } from 'react';
import './charts.css';

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  /** Text shown in the tooltip and table, e.g. "12 min". */
  display: string;
}

interface Props {
  data: readonly BarDatum[];
  title: string;
  /** Fixed maximum (e.g. 100 for percentages); defaults to the data maximum. */
  max?: number;
  /** Show every nth x label (counted back from the latest) to avoid collisions. */
  labelEvery?: number;
  height?: number;
  /** Reference line value (e.g. the 80% pass mark). */
  reference?: { value: number; label: string };
}

/**
 * Single-series bar chart: one hue, thin bars with rounded data-ends on a
 * baseline, hover/focus tooltip, and a table view for screen readers and
 * anyone who prefers numbers.
 */
export function BarChart({ data, title, max, labelEvery = 1, height = 160, reference }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const W = 600;
  const H = height;
  const top = 16;
  const bottom = 22;
  const plotH = H - top - bottom;
  const top_ = Math.max(max ?? 0, ...data.map((d) => d.value), 1e-9);
  const slot = W / Math.max(data.length, 1);
  const barW = Math.max(4, Math.min(28, slot - 6));
  const y = (v: number) => top + plotH - (v / top_) * plotH;
  const activeDatum = active !== null ? data[active] : undefined;

  return (
    <figure className="bar-chart">
      <div className="bar-chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} preserveAspectRatio="none" onMouseLeave={() => setActive(null)}>
          <line x1="0" x2={W} y1={top + plotH} y2={top + plotH} className="bar-axis" />
          {reference && (
            <g>
              <line x1="0" x2={W} y1={y(reference.value)} y2={y(reference.value)} className="bar-reference" />
            </g>
          )}
          {data.map((d, i) => {
            const x = i * slot + (slot - barW) / 2;
            const h = Math.max(0, top + plotH - y(d.value));
            const r = Math.min(4, h / 2, barW / 2);
            const yTop = top + plotH - h;
            return (
              <g key={d.key} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} tabIndex={0} aria-label={`${d.label}: ${d.display}`}>
                {/* Hit target taller than the bar. */}
                <rect x={i * slot} y={top} width={slot} height={plotH} fill="transparent" />
                {h > 0 && (
                  <path
                    className={`bar ${active === i ? 'is-active' : ''}`}
                    d={`M${x},${top + plotH} V${yTop + r} Q${x},${yTop} ${x + r},${yTop} H${x + barW - r} Q${x + barW},${yTop} ${x + barW},${yTop + r} V${top + plotH} Z`}
                  />
                )}
              </g>
            );
          })}
        </svg>
        {activeDatum && active !== null && (
          <div
            className="bar-tooltip"
            style={{ left: `${((active + 0.5) / data.length) * 100}%`, top: `${(y(activeDatum.value) / H) * 100}%` }}
            role="status"
          >
            <strong>{activeDatum.display}</strong>
            <span>{activeDatum.label}</span>
          </div>
        )}
        {reference && (
          <span className="bar-reference-label" style={{ top: `${(y(reference.value) / H) * 100}%` }}>
            {reference.label}
          </span>
        )}
      </div>
      <div className="bar-labels" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${data.length}, 1fr)` }}>
        {data.map((d, i) => (
          <span key={d.key}>{(data.length - 1 - i) % labelEvery === 0 ? d.label : ''}</span>
        ))}
      </div>
      <details className="chart-table">
        <summary>Show as table</summary>
        <table>
          <caption className="visually-hidden">{title}</caption>
          <tbody>
            {data.map((d) => (
              <tr key={d.key}>
                <th scope="row">{d.label}</th>
                <td>{d.display}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
