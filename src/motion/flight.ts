import { gsap, motionLevel } from './gsap';

export interface FlightSource {
  /** The element to copy and send (e.g. an unlocked feature's icon tile). */
  el: HTMLElement;
  /** `data-section` of the nav item it belongs to. */
  section: string;
}

/** The visible nav item for a section: the rail on wide screens, the bottom bar on phones. */
function navTarget(section: string): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(`[data-section="${section}"] .rail-icon`);
  for (const c of candidates) {
    const r = c.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return c;
  }
  return null;
}

/**
 * Sends copies of newly unlocked items from a dialog to their place in the
 * navigation along a gentle arc, then lets the nav icon take the catch. This
 * is what tells the learner *where* the new thing now lives.
 *
 * Sources are measured immediately (call before the dialog closes); the
 * copies live on <body> so the dialog can leave at its own pace.
 */
export function flyToNav(sources: FlightSource[]) {
  const level = motionLevel();
  if (level === 'minimal' || sources.length === 0) return;

  sources.forEach(({ el, section }, i) => {
    const target = navTarget(section);
    if (!target) return;
    const from = el.getBoundingClientRect();
    const to = target.getBoundingClientRect();

    if (level === 'reduced') {
      catchAt(target, i * 0.05, true);
      return;
    }

    const ghost = el.cloneNode(true) as HTMLElement;
    ghost.classList.add('flight-ghost');
    Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
    document.body.appendChild(ghost);

    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    // Control point: up and toward the destination, so the path bows out like a toss.
    const cx = dx * 0.35;
    const cy = Math.min(dy, 0) - 90 - Math.abs(dx) * 0.12;
    const endScale = Math.max(0.3, to.width / from.width);
    const p = { t: 0 };

    gsap
      .timeline({ delay: 0.06 + i * 0.09, onComplete: () => ghost.remove() })
      .to(ghost, { scale: 1.12, duration: 0.14, ease: 'power2.out' })
      .to(p, {
        t: 1,
        duration: 0.78,
        ease: 'power2.inOut',
        onUpdate: () => {
          const t = p.t;
          const u = 1 - t;
          const x = 2 * u * t * cx + t * t * dx;
          const y = 2 * u * t * cy + t * t * dy;
          const s = 1.12 + (endScale - 1.12) * t;
          gsap.set(ghost, { x, y, scale: s, rotate: Math.sin(t * Math.PI) * -14, opacity: t > 0.85 ? (1 - t) / 0.15 : 1 });
        },
      })
      .add(() => catchAt(target, 0, false), '-=0.1');
  });
}

/** The nav icon receives the item: a squash, a release, and an ink ring. */
function catchAt(target: HTMLElement, delay: number, reduced: boolean) {
  if (reduced) {
    gsap.fromTo(target, { opacity: 0.4 }, { opacity: 1, duration: 0.4, delay });
    return;
  }
  gsap.timeline({ delay })
    .to(target, { scaleX: 1.3, scaleY: 0.78, duration: 0.09, ease: 'power2.out' })
    .to(target, { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.35)', clearProps: 'transform' });
  const ring = document.createElement('span');
  ring.className = 'flight-ring';
  target.appendChild(ring);
  gsap.fromTo(ring, { scale: 0.4, opacity: 0.9 }, { scale: 2.4, opacity: 0, duration: 0.7, ease: 'expo.out', delay, onComplete: () => ring.remove() });
}
