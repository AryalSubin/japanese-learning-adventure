import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { usePresence } from 'motion/react';
import { gsap, LITE, motionLevel, ScrollTrigger, SplitText } from './gsap';
import { curtain, UNCOVER_AT } from './InkCurtain';
import { dissolve, expandFrom, isMorphing, takeSource } from './morph';
import { FEATURES, SECTIONS, featureForHubPath, sectionForPath } from '../app/features';

/**
 * How the next page change should look, decided when the route changes:
 *   curtain  moving to another section, or into/out of a lesson or reading
 *   slide    between pages of one section (tabs), in the tabs' direction
 *   morph    the tapped card grows into the page it opens (container transform)
 */
export const navFx = {
  kind: 'none' as 'none' | 'curtain' | 'slide' | 'morph',
  source: null as HTMLElement | null,
  dir: 1,
  label: { ja: '', en: '' },
  plan(from: string, to: string) {
    const a = sectionForPath(from);
    const b = sectionForPath(to);
    const hubA = from === '/' || Boolean(featureForHubPath(from)) || from.startsWith('/writing');
    const hubB = to === '/' || Boolean(featureForHubPath(to)) || to.startsWith('/writing');
    const section = SECTIONS.find((s) => s.id === b)!;
    if (a === b && hubA && hubB) {
      const index = (p: string) => FEATURES.findIndex((f) => f.to === '/' + (p.split('/')[1] ?? ''));
      this.kind = 'slide';
      this.dir = index(to) >= index(from) ? 1 : -1;
    } else {
      const card = takeSource();
      this.kind = card ? 'morph' : 'curtain';
      this.source = card;
      const feature = featureForHubPath(to);
      this.label = hubB ? { ja: feature?.ja ?? section.ja, en: feature?.label ?? section.label } : { ja: section.ja, en: section.label };
    }
  },
};

const notNested = (els: Element[]) => els.filter((el) => !els.some((other) => other !== el && other.contains(el)));

/** Words rise out of a mask, letter by letter, flipping up from below. */
function splitHeading(tl: gsap.core.Timeline, el: Element | null, at: number) {
  if (!el || !el.textContent?.trim()) return;
  const split = SplitText.create(el, { type: 'words,chars', mask: 'words' });
  tl.fromTo(
    split.chars,
    { yPercent: 120, rotateX: -85, opacity: 0, transformOrigin: '50% 100% -20px' },
    { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.1, stagger: 0.024, ease: 'silk', onComplete: () => split.revert() },
    at,
  );
}

function countUp(tl: gsap.core.Timeline, scope: Element, at: number) {
  scope.querySelectorAll('.stat .value, .dash-numbers dd, .count-up').forEach((el) => {
    const node = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && /^\s*\d+\s*$/.test(n.textContent ?? ''));
    if (!node) return;
    const end = Number(node.textContent);
    if (!end) return;
    const v = { n: 0 };
    tl.to(v, { n: end, duration: 1.2, ease: 'expo.out', onUpdate: () => void (node.textContent = String(Math.round(v.n))) }, at);
  });
  scope.querySelectorAll<HTMLElement>('.progress > span').forEach((bar) => {
    const width = bar.style.width;
    if (!width || width === '0%') return;
    // Animate a scale, not the width: the width is the real value React set and must survive.
    tl.fromTo(bar, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 1.4, ease: 'expo.out', clearProps: 'transform' }, at + 0.1);
  });
}

function entrance(page: Element, opts: { delay: number; slideDir: number }) {
  const level = motionLevel();
  const blocks = [...page.children].slice(0, 12) as HTMLElement[];
  if (level === 'reduced') {
    gsap.fromTo(blocks, { opacity: 0 }, { opacity: 1, duration: 0.3, clearProps: 'opacity' });
    return;
  }
  const vh = window.innerHeight;
  const inView = blocks.filter((b) => b.getBoundingClientRect().top < vh);
  if (LITE) return entranceLite(page, inView, opts);
  const tl = gsap.timeline({ delay: opts.delay });

  splitHeading(tl, page.querySelector('.page-title-text, .dash-title'), 0);
  const chars = page.querySelectorAll('.page-header .ja-char');
  if (chars.length) tl.fromTo(chars, { opacity: 0, y: 18, rotate: -25, scale: 0.4 }, { opacity: 1, y: 0, rotate: 0, scale: 1, duration: 0.8, stagger: 0.07, ease: 'back.out(2.6)', clearProps: 'all' }, 0.25);

  // Blur is costly on big areas: only the first blocks (header, hero) focus in from a blur.
  const stagger = { amount: Math.min(0.45, inView.length * 0.08) };
  const from = opts.slideDir ? { x: 110 * opts.slideDir, opacity: 0, skewX: -4 * opts.slideDir } : { y: 70, opacity: 0, scale: 0.965, rotateX: 9, transformPerspective: 1200, transformOrigin: '50% 0%' };
  tl.fromTo(inView, from, { x: 0, y: 0, opacity: 1, scale: 1, rotateX: 0, skewX: 0, duration: 1.15, stagger, ease: 'silk', clearProps: 'transform,opacity' }, 0.05);
  tl.fromTo(inView.slice(0, 2), { filter: 'blur(8px)' }, { filter: 'blur(0px)', duration: 0.8, stagger: 0.08, ease: 'power2.out', clearProps: 'filter' }, 0.05);
  countUp(tl, page, 0.3);
  return tl;

  // Everything further down waits below the fold and rises as it scrolls in.
  const later = notNested([...page.querySelectorAll(':scope > *, .card, .panel, [class*="grid"] > *, [class*="list"] > li')]).filter((el) => el.getBoundingClientRect().top >= vh);
  if (later.length) {
    gsap.set(later, { y: 80, opacity: 0, rotateX: 14, transformPerspective: 1000, transformOrigin: '50% 0%' });
    ScrollTrigger.batch(later, {
      start: 'top 94%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, rotateX: 0, duration: 1.1, stagger: 0.09, ease: 'silk', clearProps: 'transform,opacity' }),
    });
  }
}

/**
 * Light devices: a short, flat rise (transform and opacity only), numbers and
 * bars still fill. Nothing waits below the fold, so nothing can be left
 * half-shown, and nothing pokes outside the screen while it moves.
 */
function entranceLite(page: Element, inView: HTMLElement[], opts: { delay: number; slideDir: number }) {
  const tl = gsap.timeline({ delay: opts.delay });
  const from = opts.slideDir ? { x: 28 * opts.slideDir, opacity: 0 } : { y: 22, opacity: 0 };
  tl.fromTo(inView, from, { x: 0, y: 0, opacity: 1, duration: 0.42, stagger: Math.min(0.05, 0.3 / Math.max(1, inView.length)), ease: 'power3.out', clearProps: 'transform,opacity' }, 0);
  countUp(tl, page, 0.1);
  return tl;
}

/**
 * One page on screen. Leaving: the ink curtain floods in (or the page slides
 * away for a sibling tab); arriving: the curtain drains, the title rises
 * letter by letter, blocks arrive in a staggered 3D settle, numbers count up,
 * bars fill, and the rest waits to rise as it scrolls into view.
 */
export function PageShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [isPresent, safeToRemove] = usePresence();

  // Leaving.
  useLayoutEffect(() => {
    if (isPresent) return;
    const el = ref.current;
    const level = motionLevel();
    if (!el || level === 'minimal') return safeToRemove?.();
    if (level === 'reduced') {
      gsap.to(el, { opacity: 0, duration: 0.15, onComplete: () => safeToRemove?.() });
      return;
    }
    if (LITE && navFx.kind === 'slide') {
      // Phones, between tabs: a quick flat slide. Section changes still get the ink curtain below.
      gsap.to(el, { opacity: 0, x: -24 * navFx.dir, duration: 0.14, ease: 'power2.in', onComplete: () => safeToRemove?.() });
      return;
    }
    if (navFx.kind === 'slide') {
      gsap.to(el, { x: -90 * navFx.dir, opacity: 0, skewX: 4 * navFx.dir, duration: 0.34, ease: 'power3.in', onComplete: () => safeToRemove?.() });
      return;
    }
    if (navFx.kind === 'morph' && navFx.source) {
      const card = navFx.source;
      navFx.source = null;
      gsap.to(el, { opacity: 0, scale: 0.94, filter: 'blur(4px)', duration: 0.5, ease: 'power2.in' });
      void expandFrom(card).then(() => safeToRemove?.());
      return;
    }
    gsap.to(el, { y: -40, scale: 0.97, duration: 0.6, ease: 'power2.in' });
    void curtain.cover(navFx.label).then(() => safeToRemove?.());
  }, [isPresent, safeToRemove]);

  // Arriving.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    let ctx: gsap.Context | undefined;
    let safety: ReturnType<typeof setTimeout> | undefined;
    let started = false;
    // Under the ink, the page's own CSS animations wait (see .page-held).
    const held = curtain.isCovered();
    const release = () => root.classList.remove('page-held');
    if (held) root.classList.add('page-held');
    window.addEventListener('curtain:uncovering', release);
    const kind = navFx.kind;
    const dir = navFx.dir;
    const run = (page: Element) => {
      started = true;
      const level = motionLevel();
      if (level === 'minimal') {
        void curtain.reveal();
        dissolve();
        return;
      }
      const fromCurtain = curtain.isCovered() || isMorphing();
      void curtain.reveal();
      dissolve();
      // From under the ink, the entrance starts as the ink clears the content, not while it is still covered.
      let tl: gsap.core.Timeline | undefined;
      ctx = gsap.context(() => {
        tl = entrance(page, { delay: fromCurtain ? UNCOVER_AT - 0.06 : 0, slideDir: !fromCurtain && kind === 'slide' ? dir : 0 }) ?? undefined;
      }, root);
      // Safety net: if frames were starved (a busy phone, a backgrounded tab), never leave a page half-shown.
      safety = setTimeout(() => {
        if (tl && tl.progress() < 1) tl.progress(1);
        release();
      }, 3200);
    };
    const find = () => root.querySelector('.page');
    const first = find();
    if (first) run(first);
    const mo = first
      ? null
      : new MutationObserver(() => {
          const page = find();
          if (page && !started) {
            mo?.disconnect();
            run(page);
          }
        });
    mo?.observe(root, { childList: true, subtree: true });
    // A page without a .page wrapper (rare) still gets uncovered.
    const fallback = setTimeout(() => {
      if (!started) {
        void curtain.reveal();
        dissolve();
      }
      mo?.disconnect();
    }, 1500);
    return () => {
      window.removeEventListener('curtain:uncovering', release);
      release();
      mo?.disconnect();
      clearTimeout(fallback);
      clearTimeout(safety);
      ctx?.revert();
    };
  }, []);

  return (
    <div ref={ref} className="page-shell">
      {children}
    </div>
  );
}
