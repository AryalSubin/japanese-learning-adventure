import { useEffect } from 'react';
import { gsap, motionLevel, LITE } from './gsap';
import './fx.css';

/** Where the pointer last went down (dialogs open from here). */
export const lastPointer = { x: typeof window === 'undefined' ? 0 : window.innerWidth / 2, y: typeof window === 'undefined' ? 0 : window.innerHeight / 2 };
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => Object.assign(lastPointer, { x: e.clientX, y: e.clientY }), { capture: true, passive: true });
}

const INTERACTIVE = 'a, button, [role="button"], label, select, summary, input[type="checkbox"], input[type="radio"], input[type="range"]';
const MAGNETIC = '.btn, .icon-btn, .rail-logo, .speak-btn';
const SQUISH = '.btn, .icon-btn, .mode-card, .choice, .toggle-chip, .segmented button, .chart-script-btn, .dash-track, .lesson-row, .unlock-item, .teach-card, .ex-tile';
const TILT = '.mode-card, .lesson-row, .dash-track, .unlock-item, .dash-preview-kana, .h-card';
const BUBBLE_COLOURS = ['var(--shu)', 'var(--sakura)', 'var(--kin)', 'var(--matcha)', 'var(--ai)'];

/**
 * The tactile layer, everywhere at once, through event delegation:
 *  - magnetic buttons that lean toward the pointer and spring back;
 *  - a liquid fill that floods each button from where the pointer entered;
 *  - a squish on press and a burst of ink bubbles from the press point;
 *  - 3D tilt with a moving glare on clickable cards.
 * All of it is off for reduced or minimal motion.
 */
export function InteractionFX() {
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      window.addEventListener(type, fn, opts);
      cleanups.push(() => window.removeEventListener(type, fn, opts));
    };
    const full = () => motionLevel() === 'full';

    // ── Liquid fill origin (CSS reads --fx-x / --fx-y) ──
    const setOrigin = (el: HTMLElement, e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--fx-x', `${e.clientX - r.left}px`);
      el.style.setProperty('--fx-y', `${e.clientY - r.top}px`);
      el.style.setProperty('--fx-d', `${Math.hypot(r.width, r.height) * 2.2}px`);
    };
    on('pointerover', (e) => {
      const btn = (e.target as Element).closest<HTMLElement>('.btn');
      if (btn && !btn.contains(e.relatedTarget as Node)) setOrigin(btn, e);
    });
    on('pointerout', (e) => {
      const btn = (e.target as Element).closest<HTMLElement>('.btn');
      if (btn && !btn.contains(e.relatedTarget as Node)) setOrigin(btn, e);
    });

    // ── Magnetic pull ──
    const magnets = new WeakMap<HTMLElement, { x: gsap.QuickToFunc; y: gsap.QuickToFunc }>();
    let magnetEl: HTMLElement | null = null;
    on('pointermove', (e) => {
      if (!full() || e.pointerType !== 'mouse') return;
      const el = (e.target as Element).closest<HTMLElement>(MAGNETIC);
      if (magnetEl && magnetEl !== el) {
        gsap.to(magnetEl, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
        magnetEl = null;
      }
      if (!el || (el as HTMLButtonElement).disabled) return;
      magnetEl = el;
      let m = magnets.get(el);
      if (!m) {
        m = { x: gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' }), y: gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' }) };
        magnets.set(el, m);
      }
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      m.x(gsap.utils.clamp(-10, 10, dx * 0.22));
      m.y(gsap.utils.clamp(-7, 7, dy * 0.3));
    });

    // ── Squish and bubble burst ──
    on('pointerdown', (e) => {
      if (!full()) return;
      const target = e.target as Element;
      // Nav items squish their icon only, so the gliding pill measures true sizes.
      const el = target.closest<HTMLElement>('.rail-item, .bottom-nav-item, .section-tab')?.querySelector<HTMLElement>('.rail-icon, svg') ?? target.closest<HTMLElement>(SQUISH);
      if (el && !(el as HTMLButtonElement).disabled) {
        gsap.to(el, { scale: 0.93, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
        const release = () => {
          gsap.to(el, { scale: 1, duration: 0.9, ease: 'elastic.out(1.2, 0.3)', overwrite: 'auto', clearProps: 'scale' });
          window.removeEventListener('pointerup', release);
          window.removeEventListener('pointercancel', release);
        };
        window.addEventListener('pointerup', release);
        window.addEventListener('pointercancel', release);
      }
      if (target.closest(INTERACTIVE)) burst(e.clientX, e.clientY, (target.closest('.btn-primary, .btn-accent, .section-tab, .choice') ? 11 : 7) >> (LITE ? 1 : 0));
    });

    // ── Card tilt and glare ──
    let tiltEl: HTMLElement | null = null;
    on('pointermove', (e) => {
      if (!full() || e.pointerType !== 'mouse') return;
      const el = (e.target as Element).closest<HTMLElement>(TILT);
      if (tiltEl && tiltEl !== el) {
        gsap.to(tiltEl, { rotateX: 0, rotateY: 0, duration: 1, ease: 'elastic.out(1, 0.4)', clearProps: 'rotateX,rotateY' });
        tiltEl.classList.remove('fx-glare-on');
        tiltEl = null;
      }
      if (!el) return;
      tiltEl = el;
      el.classList.add('fx-glare');
      el.classList.add('fx-glare-on');
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const strength = r.width > 420 ? 3 : 8;
      gsap.to(el, { rotateY: (px - 0.5) * strength * 2, rotateX: (0.5 - py) * strength * 2, transformPerspective: 800, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      el.style.setProperty('--glare-x', `${px * 100}%`);
      el.style.setProperty('--glare-y', `${py * 100}%`);
    });

    return () => cleanups.forEach((c) => c());
  }, []);

  return null;
}

/** Little bubbles of ink that pop out of the press point and float off. */
export function burst(x: number, y: number, count: number) {
  const layer = document.createElement('div');
  layer.className = 'fx-burst';
  layer.style.left = `${x}px`;
  layer.style.top = `${y}px`;
  document.body.appendChild(layer);
  const bubbles = Array.from({ length: count }, (_, i) => {
    const b = document.createElement('span');
    const size = gsap.utils.random(5, 13);
    b.style.width = b.style.height = `${size}px`;
    b.style.setProperty('--c', BUBBLE_COLOURS[i % BUBBLE_COLOURS.length]!);
    if (i % 3 === 0) b.classList.add('ring');
    layer.appendChild(b);
    return b;
  });
  const tl = gsap.timeline({ onComplete: () => layer.remove() });
  bubbles.forEach((b, i) => {
    const angle = (i / count) * Math.PI * 2 + gsap.utils.random(-0.4, 0.4);
    const dist = gsap.utils.random(28, 64);
    tl.fromTo(
      b,
      { x: 0, y: 0, scale: 0, opacity: 1 },
      {
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist - gsap.utils.random(6, 22),
        scale: gsap.utils.random(0.8, 1.3),
        duration: gsap.utils.random(0.45, 0.7),
        ease: 'expo.out',
      },
      0,
    ).to(b, { opacity: 0, scale: 0, y: `-=${gsap.utils.random(10, 26)}`, duration: 0.4, ease: 'power2.in' }, '-=0.2');
  });
}
