import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { gsap, motionLevel } from '../../motion/gsap';

/**
 * Pan and zoom for a map, the way map apps do it:
 *  - drag (mouse, pen or one finger) to move, with a little glide on release;
 *  - pinch with two fingers, or ctrl/⌘ + wheel / trackpad pinch, to zoom at the fingers;
 *  - a mouse wheel zooms at the pointer; a trackpad two-finger swipe moves;
 *  - double-click / double-tap zooms in there;
 *  - from the keyboard (map focused): arrows move, + and − zoom, 0 shows everything.
 * A drag never turns into a click on what it started on.
 *
 * The content is moved with one transform (translate + scale, origin 0 0).
 */

export interface View {
  x: number;
  y: number;
  s: number;
}

export interface PanZoomApi {
  /** Animate so map point (mx, my) is at the viewport's centre (or `at`, 0..1 of its size). */
  centerOn: (mx: number, my: number, scale?: number, opts?: { instant?: boolean; at?: [number, number] }) => void;
  zoomBy: (factor: number) => void;
  fit: (instant?: boolean) => void;
  /** Animate so a box of the map fills the viewport (with some room round it). */
  fitBox: (box: { x: number; y: number; w: number; h: number }, opts?: { instant?: boolean; pad?: number; max?: number; top?: number }) => void;
  view: () => View;
}

export function usePanZoom(
  viewportRef: RefObject<HTMLElement | null>,
  contentRef: RefObject<HTMLElement | null>,
  size: { width: number; height: number },
  onChange?: (v: View) => void,
): PanZoomApi {
  const v = useRef<View>({ x: 0, y: 0, s: 1 });
  const tween = useRef<gsap.core.Tween | null>(null);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  const limits = useCallback(() => {
    const vp = viewportRef.current!;
    const { width, height } = sizeRef.current;
    const fitScale = Math.min(vp.clientWidth / width, vp.clientHeight / height);
    return { min: Math.min(fitScale * 0.92, 1), max: 1.9, vw: vp.clientWidth, vh: vp.clientHeight, fitScale };
  }, [viewportRef]);

  /** Keep the map on screen: a map smaller than the viewport is centred; a larger one can't be dragged off. */
  const clamp = useCallback(
    (t: View): View => {
      const { min, max, vw, vh } = limits();
      const s = Math.min(max, Math.max(min, t.s));
      const { width, height } = sizeRef.current;
      const w = width * s;
      const h = height * s;
      const slack = 80;
      // Smaller than the viewport: it may sit anywhere on screen, but not leave it.
      const x = w <= vw ? Math.min(vw - w, Math.max(0, t.x)) : Math.min(slack, Math.max(vw - w - slack, t.x));
      const y = h <= vh ? Math.min(vh - h, Math.max(0, t.y)) : Math.min(slack, Math.max(vh - h - slack, t.y));
      return { x, y, s };
    },
    [limits],
  );

  const apply = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    const { x, y, s } = v.current;
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
    changeRef.current?.(v.current);
  }, [contentRef]);

  const set = useCallback(
    (t: View) => {
      v.current = clamp(t);
      apply();
    },
    [clamp, apply],
  );

  const animateTo = useCallback(
    (t: View, duration = 0.7, ease = 'silk') => {
      tween.current?.kill();
      const target = clamp(t);
      if (motionLevel() !== 'full' || duration === 0) {
        v.current = target;
        apply();
        return;
      }
      tween.current = gsap.to(v.current, { ...target, duration, ease, onUpdate: apply });
    },
    [clamp, apply],
  );

  /** Zoom by `factor` keeping viewport point (px, py) fixed. */
  const zoomAt = useCallback(
    (factor: number, px: number, py: number, animate = false) => {
      const cur = v.current;
      const { min, max } = limits();
      const s = Math.min(max, Math.max(min, cur.s * factor));
      const k = s / cur.s;
      const next = { s, x: px - (px - cur.x) * k, y: py - (py - cur.y) * k };
      if (animate) animateTo(next, 0.45, 'power3.out');
      else {
        tween.current?.kill();
        set(next);
      }
    },
    [limits, animateTo, set],
  );

  const api: PanZoomApi = {
    centerOn: (mx, my, scale, opts) => {
      const { vw, vh } = limits();
      const s = scale ?? v.current.s;
      const [ax, ay] = opts?.at ?? [0.5, 0.5];
      animateTo({ s, x: vw * ax - mx * s, y: vh * ay - my * s }, opts?.instant ? 0 : 0.9);
    },
    zoomBy: (f) => {
      const { vw, vh } = limits();
      zoomAt(f, vw / 2, vh / 2, true);
    },
    fit: (instant) => {
      const { fitScale, vw, vh } = limits();
      const s = fitScale * 0.96;
      const { width, height } = sizeRef.current;
      animateTo({ s, x: (vw - width * s) / 2, y: (vh - height * s) / 2 }, instant ? 0 : 0.8);
    },
    fitBox: (box, opts) => {
      const { vw, vh: full } = limits();
      // `top`: screen pixels kept clear at the top (for controls over the map).
      const top = opts?.top ?? 0;
      const vh = full - top;
      const pad = opts?.pad ?? 0.86;
      const s = Math.min((vw / box.w) * pad, (vh / box.h) * pad, opts?.max ?? 1);
      animateTo({ s, x: vw / 2 - (box.x + box.w / 2) * s, y: top + vh / 2 - (box.y + box.h / 2) * s }, opts?.instant ? 0 : 1.1);
    },
    view: () => v.current,
  };
  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let dragged = false;
    let downAt = { x: 0, y: 0 };
    let last = { x: 0, y: 0, t: 0 };
    let vel = { x: 0, y: 0 };
    let pinch: { d: number; cx: number; cy: number } | null = null;
    let lastTap = 0;

    const local = (e: { clientX: number; clientY: number }) => {
      const r = vp.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if ((e.target as Element).closest('[data-map-ui]')) return;
      tween.current?.kill();
      pointers.set(e.pointerId, local(e));
      if (pointers.size === 1) {
        dragged = false;
        downAt = local(e);
        last = { ...downAt, t: performance.now() };
        vel = { x: 0, y: 0 };
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), cx: (a!.x + b!.x) / 2, cy: (a!.y + b!.y) / 2 };
        dragged = true;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (pointers.size >= 2 && pinch) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        const cx = (a!.x + b!.x) / 2;
        const cy = (a!.y + b!.y) / 2;
        zoomAt(d / pinch.d, cx, cy);
        set({ ...v.current, x: v.current.x + (cx - pinch.cx), y: v.current.y + (cy - pinch.cy) });
        pinch = { d, cx, cy };
        return;
      }
      if (!dragged && Math.hypot(p.x - downAt.x, p.y - downAt.y) < 6) return;
      if (!dragged) {
        dragged = true;
        vp.setPointerCapture(e.pointerId);
        vp.classList.add('is-dragging');
      }
      const now = performance.now();
      const dt = Math.max(1, now - last.t);
      vel = { x: ((p.x - last.x) / dt) * 0.6 + vel.x * 0.4, y: ((p.y - last.y) / dt) * 0.6 + vel.y * 0.4 };
      set({ ...v.current, x: v.current.x + (p.x - last.x), y: v.current.y + (p.y - last.y) });
      last = { ...p, t: now };
    };

    const onUp = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size > 0) {
        const rest = [...pointers.values()][0]!;
        last = { ...rest, t: performance.now() };
        return;
      }
      vp.classList.remove('is-dragging');
      if (dragged) {
        // Glide on, like a flicked sheet of paper.
        const speed = Math.hypot(vel.x, vel.y);
        if (speed > 0.15 && motionLevel() === 'full' && performance.now() - last.t < 80) {
          animateTo({ ...v.current, x: v.current.x + vel.x * 260, y: v.current.y + vel.y * 260 }, 0.9, 'power3.out');
        }
      } else if (e.pointerType !== 'mouse') {
        // Double tap zooms in.
        const now = performance.now();
        if (now - lastTap < 300) zoomAt(1.6, downAt.x, downAt.y, true);
        lastTap = now;
      }
    };

    // A drag must not click whatever it started on.
    const onClick = (e: MouseEvent) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    };

    const onDbl = (e: MouseEvent) => {
      if ((e.target as Element).closest('button, a')) return;
      const p = local(e);
      zoomAt(1.6, p.x, p.y, true);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e);
      // Mouse wheels move in big notches (≈100px or whole lines); trackpads in small steps, often sideways too.
      const trackpadPan = !e.ctrlKey && e.deltaMode === 0 && (Math.abs(e.deltaX) > 0.5 || Math.abs(e.deltaY) < 50);
      if (trackpadPan) {
        tween.current?.kill();
        set({ ...v.current, x: v.current.x - e.deltaX, y: v.current.y - e.deltaY });
        return;
      }
      const px = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
      zoomAt(Math.exp(-px * (e.ctrlKey ? 0.012 : 0.0022)), p.x, p.y);
    };

    const onKey = (e: KeyboardEvent) => {
      if (!vp.contains(e.target as Node) || e.ctrlKey || e.metaKey || e.altKey) return;
      const step = 90;
      const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
      const m = moves[e.key];
      if (m) {
        e.preventDefault();
        animateTo({ ...v.current, x: v.current.x + m[0], y: v.current.y + m[1] }, 0.35, 'power2.out');
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        apiRef.current.zoomBy(1.3);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        apiRef.current.zoomBy(1 / 1.3);
      } else if (e.key === '0') {
        e.preventDefault();
        apiRef.current.fit();
      }
    };

    const ro = new ResizeObserver(() => set(v.current));
    ro.observe(vp);

    vp.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    vp.addEventListener('click', onClick, true);
    vp.addEventListener('dblclick', onDbl);
    vp.addEventListener('wheel', onWheel, { passive: false });
    vp.addEventListener('keydown', onKey);
    return () => {
      ro.disconnect();
      tween.current?.kill();
      vp.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      vp.removeEventListener('click', onClick, true);
      vp.removeEventListener('dblclick', onDbl);
      vp.removeEventListener('wheel', onWheel);
      vp.removeEventListener('keydown', onKey);
    };
  }, [viewportRef, set, zoomAt, animateTo]);

  return api;
}
