import type { RegionTheme } from '../../types/curriculum';

/**
 * Original vector scenery for each map region, drawn in a 1000-wide space.
 * Decorations sit at the edges, away from the winding path in the middle.
 * Ambient motion uses CSS classes that respect reduced-motion settings.
 */

export const REGION_COLORS: Record<RegionTheme, { ground: string; accent: string; far: string }> = {
  village: { ground: '#eef2df', accent: '#f2b3c4', far: '#dfe8cc' },
  forest: { ground: '#e2ead5', accent: '#5f8a45', far: '#cbdab8' },
  temple: { ground: '#f2e6d4', accent: '#c3352b', far: '#e8d6bb' },
  mountain: { ground: '#e7ebef', accent: '#6d7f99', far: '#d3dbe5' },
  city: { ground: '#f1e9dd', accent: '#c49a2c', far: '#e4d7c3' },
};

export function SakuraTree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 C -2 -30 4 -50 0 -70" stroke="#6b4a3a" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M0 -50 L 18 -66" stroke="#6b4a3a" strokeWidth="4" strokeLinecap="round" />
      <g className="anim-sway" style={{ transformBox: 'fill-box' }}>
        <circle cx="-16" cy="-78" r="24" fill="#f6c6d2" />
        <circle cx="14" cy="-84" r="26" fill="#f2b3c4" />
        <circle cx="0" cy="-102" r="22" fill="#f8d3dc" />
        <circle cx="24" cy="-66" r="16" fill="#f6c6d2" />
      </g>
    </g>
  );
}

export function House({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-34" y="-36" width="68" height="36" fill="#fffaf0" stroke="#3b312b" strokeWidth="2" />
      <path d="M-46 -34 L0 -64 L46 -34 Z" fill="#3b4a5e" stroke="#3b312b" strokeWidth="2" strokeLinejoin="round" />
      <rect x="-10" y="-22" width="20" height="22" fill="#a77b52" />
      <rect x="-28" y="-28" width="12" height="10" fill="#f4e3b8" stroke="#3b312b" strokeWidth="1.5" />
    </g>
  );
}

export function Pine({ x, y, s = 1, color = '#4f7a3a' }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="-14" width="8" height="14" fill="#6b4a3a" />
      <g className="anim-sway" style={{ transformBox: 'fill-box' }}>
        <path d="M0 -90 L30 -40 L-30 -40 Z" fill={color} />
        <path d="M0 -66 L36 -12 L-36 -12 Z" fill={color} opacity="0.9" />
      </g>
    </g>
  );
}

export function Bamboo({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="anim-sway" style={{ transformBox: 'fill-box' }}>
      {[0, 14, 26].map((dx, i) => (
        <g key={i}>
          <rect x={dx} y={-130 + i * 12} width="7" height={130 - i * 12} rx="3" fill="#8db36a" />
          {[30, 60, 90].map((dy) => (
            <rect key={dy} x={dx - 1} y={-dy} width="9" height="3" fill="#6d9150" />
          ))}
        </g>
      ))}
    </g>
  );
}

function Firefly({ x, y, d }: { x: number; y: number; d: number }) {
  return <circle cx={x} cy={y} r="3" fill="#f7e27a" className="anim-lantern" style={{ animationDelay: `${d}s` }} />;
}

export function Pagoda({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const tiers = [0, 1, 2];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {tiers.map((t) => (
        <g key={t} transform={`translate(0 ${-t * 38})`}>
          <rect x={-26 + t * 4} y="-30" width={52 - t * 8} height="30" fill="#f3e2c6" stroke="#3b312b" strokeWidth="2" />
          <path d={`M${-48 + t * 6} -30 Q0 ${-44} ${48 - t * 6} -30 L${38 - t * 6} -40 L${-38 + t * 6} -40 Z`} fill="#8b2c24" stroke="#3b312b" strokeWidth="2" />
        </g>
      ))}
      <line x1="0" y1="-154" x2="0" y2="-120" stroke="#3b312b" strokeWidth="3" />
    </g>
  );
}

export function Torii({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-36" y="-70" width="8" height="70" fill="#c3352b" />
      <rect x="28" y="-70" width="8" height="70" fill="#c3352b" />
      <rect x="-44" y="-62" width="88" height="7" fill="#c3352b" />
      <path d="M-54 -78 Q0 -86 54 -78 L50 -70 L-50 -70 Z" fill="#2a2622" />
    </g>
  );
}

export function Lantern({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-3" y="-40" width="6" height="40" fill="#8a8178" />
      <rect x="-14" y="-62" width="28" height="22" rx="3" fill="#f6d68a" className="anim-lantern" />
      <path d="M-18 -62 L0 -74 L18 -62 Z" fill="#8a8178" />
    </g>
  );
}

export function Peak({ x, y, w, h, snow = true }: { x: number; y: number; w: number; h: number; snow?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-w / 2} 0 L0 ${-h} L${w / 2} 0 Z`} fill="#9aa8bc" />
      {snow && <path d={`M${-w * 0.14} ${-h * 0.72} L0 ${-h} L${w * 0.14} ${-h * 0.72} L${w * 0.05} ${-h * 0.66} L${-w * 0.04} ${-h * 0.74} Z`} fill="#ffffff" />}
    </g>
  );
}

export function Rooftops({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 70, 140].map((dx, i) => (
        <g key={dx} transform={`translate(${dx} ${i % 2 ? -10 : 0})`}>
          <rect x="-28" y="-34" width="56" height="34" fill="#f8efe0" stroke="#3b312b" strokeWidth="2" />
          <path d="M-38 -32 L0 -56 L38 -32 Z" fill="#4b4038" stroke="#3b312b" strokeWidth="2" strokeLinejoin="round" />
          <line x1="-20" y1="-18" x2="20" y2="-18" stroke="#3b312b" strokeWidth="1.5" />
        </g>
      ))}
    </g>
  );
}

export function Hanging({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-60 0 Q0 22 60 0" fill="none" stroke="#3b312b" strokeWidth="1.5" />
      {[-40, -10, 20, 48].map((dx, i) => (
        <g key={dx} transform={`translate(${dx} ${10 + (i % 2) * 4})`}>
          <line x1="0" y1="0" x2="0" y2="6" stroke="#3b312b" />
          <ellipse cx="0" cy="16" rx="9" ry="11" fill="#d9483b" className="anim-lantern" style={{ animationDelay: `${i * 0.4}s` }} />
        </g>
      ))}
    </g>
  );
}

function Cloud({ y, delay, duration }: { y: number; delay: number; duration: number }) {
  return (
    <g className="map-cloud" style={{ animationDelay: `${delay}s`, animationDuration: `${duration}s` }}>
      <g transform={`translate(0 ${y})`}>
        <ellipse cx="0" cy="0" rx="46" ry="14" fill="#ffffff" opacity="0.85" />
        <ellipse cx="24" cy="-8" rx="26" ry="14" fill="#ffffff" opacity="0.85" />
      </g>
    </g>
  );
}

export function RegionScenery({ theme, height }: { theme: RegionTheme; height: number }) {
  const h = height;
  switch (theme) {
    case 'village':
      return (
        <g>
          <SakuraTree x={90} y={h * 0.3} s={1.1} />
          <House x={880} y={h * 0.22} />
          <SakuraTree x={930} y={h * 0.55} s={0.9} />
          <House x={110} y={h * 0.66} s={0.9} />
          <SakuraTree x={70} y={h * 0.92} s={0.8} />
          <path d={`M820 ${h * 0.85} q30 -12 60 0 t60 0 t60 0`} className="map-water" />
          <Cloud y={h * 0.12} delay={0} duration={70} />
        </g>
      );
    case 'forest':
      return (
        <g>
          <Pine x={80} y={h * 0.25} s={1.2} />
          <Pine x={140} y={h * 0.4} s={0.9} color="#3f6a33" />
          <Bamboo x={870} y={h * 0.35} />
          <Pine x={920} y={h * 0.7} s={1.1} />
          <Pine x={90} y={h * 0.85} s={1} color="#3f6a33" />
          {[
            [200, 0.2],
            [820, 0.5],
            [160, 0.62],
            [880, 0.86],
          ].map(([x, f], i) => (
            <Firefly key={i} x={x!} y={h * f!} d={i * 0.7} />
          ))}
        </g>
      );
    case 'temple':
      return (
        <g>
          <Pagoda x={110} y={h * 0.45} />
          <Torii x={880} y={h * 0.3} s={1.1} />
          <Lantern x={850} y={h * 0.7} />
          <Lantern x={920} y={h * 0.74} />
          <Pine x={120} y={h * 0.9} s={0.8} />
        </g>
      );
    case 'mountain':
      return (
        <g>
          <Peak x={110} y={h * 0.4} w={220} h={180} />
          <Peak x={900} y={h * 0.32} w={200} h={150} />
          <Peak x={860} y={h * 0.8} w={160} h={110} snow={false} />
          <Pine x={70} y={h * 0.82} s={0.8} color="#56704f" />
          <Cloud y={h * 0.2} delay={-20} duration={90} />
          <Cloud y={h * 0.6} delay={-50} duration={110} />
        </g>
      );
    case 'city':
      return (
        <g>
          <Rooftops x={60} y={h * 0.3} />
          <Hanging x={880} y={h * 0.18} />
          <Rooftops x={790} y={h * 0.62} />
          <Hanging x={120} y={h * 0.7} />
          <Lantern x={80} y={h * 0.95} />
        </g>
      );
  }
}
