import { gsap, blur } from './gsap';

/**
 * Container transform: the card you tap grows into the page it opens.
 * A click on a card-like link is remembered; if a page change follows
 * straight away, the card's shape expands to fill the screen while the old
 * page falls away, then dissolves to show the new page.
 */
const CARDS = '.mode-card, .lesson-row, .dash-track, .h-card, .unlock-item, .dash-continue, .story-card, .card[href]';

let source: { el: HTMLElement; at: number } | null = null;
let sheet: HTMLDivElement | null = null;

if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target as Element | null;
      const card = target?.closest<HTMLElement>(CARDS);
      if (card && card.closest('a[href]')) source = { el: card, at: performance.now() };
    },
    true,
  );
}

/** The card clicked just now, if any (used once). */
export function takeSource(): HTMLElement | null {
  const s = source;
  source = null;
  if (!s || performance.now() - s.at > 800 || !s.el.isConnected) return null;
  return s.el;
}

const paper = () => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#fffcf5';

function paint(el: HTMLElement) {
  const cs = getComputedStyle(el);
  const bg = cs.backgroundColor;
  const clear = bg === 'transparent' || /rgba\(.*,\s*0\)$/.test(bg);
  return { bg: clear ? paper() : bg, radius: cs.borderRadius || '18px' };
}

/** Grows the card to cover the screen. Resolves once covered. */
export function expandFrom(card: HTMLElement): Promise<void> {
  sheet?.remove();
  const r = card.getBoundingClientRect();
  const { bg, radius } = paint(card);
  const el = document.createElement('div');
  el.className = 'morph-sheet';
  el.style.background = bg;
  const ghost = card.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('href');
  ghost.className += ' morph-ghost';
  ghost.style.width = `${r.width}px`;
  ghost.style.height = `${r.height}px`;
  el.appendChild(ghost);
  document.body.appendChild(el);
  sheet = el;
  card.style.visibility = 'hidden';

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return new Promise((resolve) => {
    gsap
      .timeline({ onComplete: () => resolve() })
      .fromTo(
        el,
        { left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: radius, boxShadow: '0 10px 30px rgb(30 26 22 / 0.12)' },
        { left: 0, top: 0, width: vw, height: vh, borderRadius: 0, boxShadow: '0 40px 120px rgb(30 26 22 / 0.3)', duration: 0.62, ease: 'silk' },
      )
      .to(ghost, { opacity: 0, scale: 1.08, filter: blur(6), duration: 0.28, ease: 'power2.in' }, 0)
      .to(el, { backgroundColor: paper(), duration: 0.45, ease: 'power1.inOut' }, 0.15);
  });
}

/** Dissolves the sheet to show the new page beneath. */
export function dissolve() {
  const el = sheet;
  if (!el) return;
  sheet = null;
  gsap.to(el, { opacity: 0, scale: 1.04, duration: 0.55, ease: 'power2.out', onComplete: () => el.remove() });
}

export const isMorphing = () => Boolean(sheet);
