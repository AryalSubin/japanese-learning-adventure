/**
 * Original vector artwork for companion environments and garden decorations.
 */

export interface EnvironmentTheme {
  sky: [string, string];
  hill: string;
  hillFar: string;
  ground: string;
  particle: string | null;
  tree: string;
  night: boolean;
}

export const ENVIRONMENT_THEMES: Record<string, EnvironmentTheme> = {
  'env-spring': { sky: ['#fbe9ee', '#f6f0e2'], hillFar: '#cfdcbc', hill: '#a9c08a', ground: '#8fae6b', particle: '#f4b6c6', tree: '#f2b3c4', night: false },
  'env-summer': { sky: ['#ffd9a8', '#ffeccc'], hillFar: '#b9cf8f', hill: '#86a95c', ground: '#6f9446', particle: null, tree: '#5f8f3e', night: false },
  'env-autumn': { sky: ['#f7d7b5', '#f8ecdc'], hillFar: '#d9b27a', hill: '#c48a4a', ground: '#a7733d', particle: '#d6542f', tree: '#d6542f', night: false },
  'env-winter': { sky: ['#dfe8f1', '#f4f6f8'], hillFar: '#e7edf2', hill: '#ffffff', ground: '#f1f4f7', particle: '#ffffff', tree: '#e9eef3', night: false },
  'env-night': { sky: ['#1d2b45', '#3a4a6b'], hillFar: '#2c3a57', hill: '#263248', ground: '#1f293c', particle: null, tree: '#3b4c6e', night: true },
};

export function EnvironmentBackdrop({ environmentId, className }: { environmentId: string; className?: string }) {
  const t = ENVIRONMENT_THEMES[environmentId] ?? ENVIRONMENT_THEMES['env-spring']!;
  const id = `sky-${environmentId}`;
  return (
    <svg className={className} viewBox="0 0 400 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={t.sky[0]} />
          <stop offset="1" stopColor={t.sky[1]} />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill={`url(#${id})`} />
      {t.night ? (
        <g fill="#f8f0d8">
          <circle cx="320" cy="44" r="18" />
          {[40, 90, 150, 210, 260, 370].map((x, i) => (
            <circle key={x} cx={x} cy={20 + ((i * 37) % 50)} r="1.4" opacity="0.8" />
          ))}
        </g>
      ) : (
        <circle cx="318" cy="52" r="22" fill={environmentId === 'env-winter' ? '#f3f6f9' : '#f8c9a0'} opacity="0.75" />
      )}
      <g className="scene-cloud" opacity={t.night ? 0.2 : 0.7} fill="#fff">
        <ellipse cx="80" cy="48" rx="34" ry="9" />
        <ellipse cx="100" cy="42" rx="20" ry="9" />
      </g>
      <path d="M0 150c60-40 120-46 190-20s140 10 210-24v114H0z" fill={t.hillFar} />
      <path d="M0 176c70-30 150-34 220-12s120 8 180-14v70H0z" fill={t.hill} />
      <rect y="196" width="400" height="24" fill={t.ground} />
      {/* A tree on the left that sways */}
      <g className="anim-sway" style={{ transformOrigin: '52px 196px' }}>
        <path d="M50 196c2-24 0-46-6-62M50 160c8-6 14-14 16-24" stroke={t.night ? '#141b29' : '#5a4232'} strokeWidth="6" fill="none" strokeLinecap="round" />
        <g fill={t.tree} opacity={t.night ? 0.7 : 0.95}>
          <circle cx="40" cy="124" r="22" />
          <circle cx="64" cy="118" r="18" />
          <circle cx="54" cy="100" r="20" />
          <circle cx="28" cy="108" r="14" />
        </g>
      </g>
      {(environmentId === 'env-summer' || t.night) && (
        <g className="anim-lantern">
          <path d="M250 70h120" stroke={t.night ? '#56627c' : '#8a6a4a'} strokeWidth="1.5" />
          {[268, 300, 332, 364].map((x) => (
            <g key={x}>
              <rect x={x - 7} y="72" width="14" height="18" rx="6" fill="#e8553f" />
              <rect x={x - 4} y="70" width="8" height="3" fill="#2a2622" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

/** Small decoration artwork, rendered at ~64px. */
export function DecorationArt({ id, size = 64 }: { id: string; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 64 64', 'aria-hidden': true as const };
  switch (id) {
    case 'deco-stone-lantern':
      return (
        <svg {...common}>
          <g fill="#a5a096" stroke="#57524a" strokeWidth="2">
            <path d="M14 22 32 10l18 12z" />
            <rect x="20" y="22" width="24" height="16" rx="2" />
            <rect x="27" y="38" width="10" height="14" />
            <rect x="18" y="52" width="28" height="6" rx="2" />
          </g>
          <rect className="anim-lantern" x="26" y="26" width="12" height="8" rx="2" fill="#ffcf6e" />
        </svg>
      );
    case 'deco-bonsai':
      return (
        <svg {...common}>
          <path d="M32 50c0-10-6-16-2-24M32 36c6-2 10-8 10-12" stroke="#6a4a32" strokeWidth="4" fill="none" strokeLinecap="round" />
          <g fill="#56743a">
            <ellipse cx="24" cy="24" rx="12" ry="7" />
            <ellipse cx="42" cy="20" rx="10" ry="6" />
            <ellipse cx="34" cy="14" rx="9" ry="5" />
          </g>
          <path d="M14 50h36l-4 10H18z" fill="#2f4a6d" />
        </svg>
      );
    case 'deco-koi-pond':
      return (
        <svg {...common}>
          <ellipse cx="32" cy="44" rx="28" ry="14" fill="#7fa7c6" stroke="#4e6f8c" strokeWidth="2" />
          <path d="M20 44c4-4 10-4 12 0-2 4-8 4-12 0zM32 44l-4-3v6z" fill="#e2683c" />
          <path d="M40 40c4-3 9-3 10 0-1 3-6 3-10 0z" fill="#fff" stroke="#e2683c" strokeWidth="1.5" />
          <circle cx="48" cy="48" r="3" fill="#56743a" />
        </svg>
      );
    case 'deco-wind-chime':
      return (
        <svg {...common}>
          <path d="M32 4v8" stroke="#57524a" strokeWidth="2" />
          <path d="M20 26c0-10 24-10 24 0z" fill="#cfe6f2" stroke="#4e6f8c" strokeWidth="2" />
          <path d="M32 26v10" stroke="#57524a" strokeWidth="1.5" />
          <g className="anim-sway" style={{ transformOrigin: '32px 36px' }}>
            <rect x="26" y="36" width="12" height="20" rx="2" fill="#f6d9d3" stroke="#c3352b" strokeWidth="1.5" />
          </g>
        </svg>
      );
    case 'deco-daruma':
      return (
        <svg {...common}>
          <ellipse cx="32" cy="36" rx="20" ry="22" fill="#c3352b" stroke="#7c1f18" strokeWidth="2" />
          <ellipse cx="32" cy="30" rx="12" ry="11" fill="#fffcf5" />
          <circle cx="27" cy="29" r="3" fill="#2a2622" />
          <circle cx="37" cy="29" r="3" fill="none" stroke="#2a2622" strokeWidth="1.5" />
          <path d="M28 36q4 3 8 0" stroke="#2a2622" strokeWidth="1.5" fill="none" />
          <path d="M22 48q10 6 20 0" stroke="#c49a2c" strokeWidth="2.5" fill="none" />
        </svg>
      );
    case 'deco-torii':
      return (
        <svg {...common}>
          <g fill="#c3352b" stroke="#7c1f18" strokeWidth="1.5">
            <path d="M6 12q26 6 52 0l-2 7q-24 4-48 0z" />
            <rect x="12" y="22" width="40" height="5" />
            <rect x="16" y="18" width="6" height="42" />
            <rect x="42" y="18" width="6" height="42" />
          </g>
          <rect x="4" y="9" width="56" height="4" rx="2" fill="#2a2622" />
        </svg>
      );
    case 'deco-tea-set':
      return (
        <svg {...common}>
          <path d="M14 30h28v8a14 14 0 0 1-28 0z" fill="#56743a" stroke="#3f5729" strokeWidth="2" />
          <path d="M42 34c8 0 8 10 0 10" stroke="#3f5729" strokeWidth="2.5" fill="none" />
          <path d="M20 30q8-10 16 0" stroke="#3f5729" strokeWidth="2.5" fill="none" />
          <path d="M44 48h12v4a6 6 0 0 1-12 0z" fill="#fffcf5" stroke="#57524a" strokeWidth="2" />
          <path d="M8 58h48" stroke="#8a6a4a" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="32" cy="32" r="20" fill="#ece3cf" />
        </svg>
      );
  }
}
