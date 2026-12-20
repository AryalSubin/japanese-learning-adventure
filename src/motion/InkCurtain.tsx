import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, motionLevel, LITE } from './gsap';
import './curtain.css';

/**
 * The page-change curtain: two sheets of liquid ink (vermilion, then sumi)
 * flood up over the page with a domed leading edge, the destination's name
 * is brushed onto the ink in big kana, then the sheets drain away upward,
 * trailing a drooping edge, to reveal the new page.
 *
 * Imperative API (one curtain per app): `curtain.cover(label)` resolves when
 * the page is hidden; `curtain.reveal()` resolves when it is fully shown.
 */
interface Label {
  ja: string;
  en: string;
}

/** The app opens under the ink (with full motion), before any component has mounted. */
let startsCovered = typeof window !== 'undefined' && motionLevel() === 'full';

/** Seconds into the drain at which the page is mostly visible again. */
export const UNCOVER_AT = 0.42;

type Api = { cover: (label: Label) => Promise<void>; reveal: () => Promise<void>; isCovered: () => boolean };
let api: Api | null = null;

export const curtain = {
  cover: (label: Label) => api?.cover(label) ?? Promise.resolve(),
  reveal: () => api?.reveal() ?? Promise.resolve(),
  isCovered: () => api?.isCovered() ?? startsCovered,
};

/** True while no curtain is over the page (settles a beat after it drains). */
export function useCurtainClear(): boolean {
  const [clear, setClear] = useState(() => !curtain.isCovered());
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const covered = () => {
      clearTimeout(t);
      setClear(false);
    };
    const revealed = () => {
      clearTimeout(t);
      t = setTimeout(() => setClear(true), 120);
    };
    window.addEventListener('curtain:covered', covered);
    window.addEventListener('curtain:revealed', revealed);
    if (!curtain.isCovered()) setClear(true);
    return () => {
      clearTimeout(t);
      window.removeEventListener('curtain:covered', covered);
      window.removeEventListener('curtain:revealed', revealed);
    };
  }, []);
  return clear;
}

/** The ink has drained far enough that the page beneath can be seen. */
let showing = !startsCovered;

/**
 * False while a curtain hides the page; true from the moment the ink drains
 * off it. Page components hold their own entrance animations until then, so
 * nothing plays unseen under the ink.
 */
export function usePageRevealed(): boolean {
  const [revealed, setRevealed] = useState(() => showing && !curtain.isCovered());
  useEffect(() => {
    if (showing && !curtain.isCovered()) setRevealed(true);
    const on = () => setRevealed(true);
    window.addEventListener('curtain:uncovering', on);
    return () => window.removeEventListener('curtain:uncovering', on);
  }, []);
  return revealed;
}

/** Resolves once no curtain is over the page (immediately if none is). */
export function whenUncovered(): Promise<void> {
  if (!curtain.isCovered()) return Promise.resolve();
  return new Promise((resolve) => window.addEventListener('curtain:revealed', () => resolve(), { once: true }));
}

export function InkCurtain({ intro }: { intro?: Label }) {
  const root = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const covered = useRef(Boolean(intro) && startsCovered);
  const tl = useRef<gsap.core.Timeline | null>(null);
  // The intro holds long enough to be read, however fast the first page is.
  const holdUntil = useRef(covered.current ? performance.now() + (LITE ? 700 : 1400) : 0);

  useLayoutEffect(() => {
    const el = root.current!;
    gsap.set(el.querySelectorAll('.curtain-sheet'), { y: 0, yPercent: 100 });
    // Two sheets that only ever move by transform (GPU-composited); each has
    // an elliptical edge that only scales, which makes the liquid dome.
    const sheets = [...el.querySelectorAll<HTMLElement>('.curtain-sheet')];
    const edges = sheets.map((sh) => sh.querySelector<HTMLElement>('.curtain-edge')!);
    const place = (mode: 'rise' | 'drain', yPercent: number) => {
      sheets.forEach((sh) => sh.classList.toggle('is-draining', mode === 'drain'));
      gsap.set(sheets, { y: 0, yPercent });
      gsap.set(edges, { scaleY: 0 });
    };

    const setLabel = (label: Label) => {
      const box = labelRef.current!;
      box.innerHTML = '';
      const ja = document.createElement('div');
      ja.className = 'curtain-ja';
      ja.lang = 'ja';
      for (const ch of label.ja) {
        const c = document.createElement('span');
        c.textContent = ch;
        ja.appendChild(c);
      }
      const en = document.createElement('div');
      en.className = 'curtain-en';
      en.textContent = label.en;
      box.append(ja, en);
    };

    if (covered.current) {
      // First load: start under the ink with the app's name on it.
      place('rise', 0);
      setLabel(intro!);
      gsap.set(el, { autoAlpha: 1 });
      gsap.fromTo(
        labelRef.current!.querySelectorAll('.curtain-ja span, .curtain-en'),
        { yPercent: 110, opacity: 0, rotate: 8 },
        { yPercent: 0, opacity: 1, rotate: 0, duration: 0.9, stagger: 0.06, ease: 'back.out(1.8)' },
      );
    }

    api = {
      isCovered: () => covered.current,
      cover: (label) =>
        new Promise<void>((resolve) => {
          if (motionLevel() !== 'full') return resolve();
          tl.current?.kill();
          setLabel(label);
          covered.current = true;
          showing = false;
          window.dispatchEvent(new Event('curtain:covered'));
          place('rise', 100);
          const t = gsap.timeline({ onComplete: resolve });
          t.set(el, { autoAlpha: 1 });
          sheets.forEach((sh, i) => {
            t.to(sh, { yPercent: 0, duration: 0.62, ease: 'liquid' }, i * 0.08);
            t.to(edges[i]!, { keyframes: { scaleY: [0, 1, 0.55, 0] }, duration: 0.62, ease: 'none' }, i * 0.08);
          });
          const chars = labelRef.current!.querySelectorAll('.curtain-ja span');
          t.fromTo(chars, { yPercent: 120, opacity: 0, rotate: 12, scale: 0.7 }, { yPercent: 0, opacity: 1, rotate: 0, scale: 1, duration: 0.55, stagger: 0.045, ease: 'back.out(2.2)' }, 0.28);
          t.fromTo(labelRef.current!.querySelector('.curtain-en'), { opacity: 0, y: 10, scaleX: 1.4 }, { opacity: 1, y: 0, scaleX: 1, duration: 0.5, ease: 'expo.out' }, 0.38);
          tl.current = t;
        }),
      reveal: () =>
        new Promise<void>((resolve) => {
          if (!covered.current) {
            if (!showing) {
              showing = true;
              window.dispatchEvent(new Event('curtain:uncovering'));
            }
            return resolve();
          }
          const wait = holdUntil.current - performance.now();
          if (wait > 0) {
            setTimeout(() => void api?.reveal().then(resolve), wait);
            return;
          }
          covered.current = false;
          startsCovered = false;
          tl.current?.kill();
          const t = gsap.timeline({
            onComplete: () => {
              hide();
              window.dispatchEvent(new Event('curtain:revealed'));
              resolve();
            },
          });
          // About when the ink has drained off the top of the content.
          t.call(
            () => {
              showing = true;
              window.dispatchEvent(new Event('curtain:uncovering'));
            },
            [],
            UNCOVER_AT,
          );
          const parts = labelRef.current!.querySelectorAll('.curtain-ja span, .curtain-en');
          t.to(parts, { yPercent: -120, opacity: 0, rotate: -8, duration: 0.32, stagger: 0.025, ease: 'power3.in' }, 0);
          // Sumi drains first so the vermilion flashes through on its way out.
          place('drain', 0);
          [1, 0].forEach((i, order) => {
            t.to(sheets[i]!, { yPercent: -100, duration: 0.75, ease: 'liquid' }, 0.18 + order * 0.09);
            t.to(edges[i]!, { keyframes: { scaleY: [0, 1, 0.6, 0] }, duration: 0.75, ease: 'none' }, 0.18 + order * 0.09);
          });
          tl.current = t;
        }),
    };

    /** Fully hidden and emptied, so nothing of the curtain can linger over the page. */
    function hide() {
      gsap.set(el, { autoAlpha: 0 });
      place('rise', 100);
      labelRef.current!.innerHTML = '';
    }

    // Never leave the page hidden, whatever happens; and if an animation was
    // interrupted while uncovered (a fast double navigation, a hot reload),
    // put the curtain away rather than leave its label floating on the page.
    const safety = setInterval(() => {
      if (!covered.current && !tl.current?.isActive() && gsap.getProperty(el, 'opacity') !== 0) hide();
      if (covered.current && !gsap.isTweening(sheets[0]!)) {
        const stuckSince = (el as HTMLElement & { _since?: number })._since ?? Date.now();
        (el as HTMLElement & { _since?: number })._since = stuckSince;
        if (Date.now() - stuckSince > 2500) void api?.reveal();
      } else {
        (el as HTMLElement & { _since?: number })._since = undefined;
      }
    }, 500);

    return () => {
      clearInterval(safety);
      tl.current?.kill();
      if (!covered.current) hide();
      api = null;
    };
  }, [intro]);

  return (
    <div className="ink-curtain" ref={root} aria-hidden="true">
      <div className="curtain-sheet curtain-shu">
        <span className="curtain-edge" />
      </div>
      <div className="curtain-sheet curtain-sumi">
        <span className="curtain-edge" />
        {/* The name is written on the ink itself: it rides in and drains out with the sheet, never over bare paper. */}
        <div className="curtain-label" ref={labelRef} />
      </div>
    </div>
  );
}
