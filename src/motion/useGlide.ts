import { useLayoutEffect, useRef, type RefObject } from 'react';
import { gsap, motionLevel } from './gsap';

interface GlideOptions {
  /** Extra space around the target, in px. */
  padX?: number;
  padY?: number;
  /** When this changes the indicator jumps instead of gliding (e.g. a different set of tabs). */
  resetKey?: string;
}

/**
 * Moves one indicator element (`glideRef`) onto whichever element inside
 * `containerRef` matches `selector`, whenever `activeKey` changes.
 *
 * The edge in the direction of travel leaves first and the trailing edge
 * follows, so the pill stretches toward its destination and settles into
 * shape there, like a drop of ink being drawn across paper.
 */
export function useGlide(containerRef: RefObject<HTMLElement | null>, glideRef: RefObject<HTMLElement | null>, selector: string, activeKey: string, options: GlideOptions = {}) {
  const { padX = 0, padY = 0, resetKey } = options;
  const box = useRef<{ l: number; t: number; r: number; b: number } | null>(null);
  const lastReset = useRef(resetKey);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const glide = glideRef.current;
    if (!container || !glide) return;

    const apply = () => {
      const b = box.current!;
      gsap.set(glide, { x: b.l, y: b.t, width: Math.max(0, b.r - b.l), height: Math.max(0, b.b - b.t) });
    };

    const measure = () => {
      const target = container.querySelector<HTMLElement>(selector);
      if (!target) return null;
      const c = container.getBoundingClientRect();
      const r = target.getBoundingClientRect();
      if (r.width === 0) return null;
      return { l: r.left - c.left - padX + container.scrollLeft, t: r.top - c.top - padY + container.scrollTop, r: r.right - c.left + padX + container.scrollLeft, b: r.bottom - c.top + padY + container.scrollTop };
    };

    const goTo = (instant: boolean) => {
      const next = measure();
      if (!next) {
        gsap.to(glide, { opacity: 0, duration: 0.15 });
        // The target may not be laid out yet (mounting, or entering): try again shortly.
        if (tries++ < 20) raf = requestAnimationFrame(() => goTo(true));
        return;
      }
      const from = box.current;
      gsap.killTweensOf(box.current ?? {});
      if (!from || instant || motionLevel() !== 'full') {
        const wasHidden = !from || gsap.getProperty(glide, 'opacity') === 0;
        box.current = { ...next };
        apply();
        if (wasHidden || motionLevel() !== 'minimal') gsap.to(glide, { opacity: 1, duration: motionLevel() === 'minimal' ? 0 : 0.2 });
        return;
      }
      gsap.set(glide, { opacity: 1 });
      const state = box.current!;
      const down = next.t > from.t;
      const right = next.l > from.l;
      const lead = { duration: 0.32, ease: 'power3.out', onUpdate: apply };
      const trail = { duration: 0.58, ease: 'expo.out', delay: 0.04, onUpdate: apply };
      gsap.to(state, { ...(down ? { b: next.b } : { t: next.t }), ...(right ? { r: next.r } : { l: next.l }), ...lead });
      gsap.to(state, { ...(down ? { t: next.t } : { b: next.b }), ...(right ? { l: next.l } : { r: next.r }), ...trail });
    };

    let tries = 0;
    let raf = 0;
    const reset = lastReset.current !== resetKey;
    lastReset.current = resetKey;
    goTo(reset);

    const ro = new ResizeObserver(() => goTo(true));
    ro.observe(container);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [containerRef, glideRef, selector, activeKey, padX, padY, resetKey]);
}
