import { useCallback, useEffect, useRef, useState } from 'react';
import type { DrawnStroke, Point } from '../../../types/writing';
import { drawSegment, redrawAll } from './renderStrokes';

/**
 * Drawing surface lifecycle: device-pixel-ratio scaling, responsive resizing,
 * pointer input (mouse, touch and stylus via Pointer Events) and stroke
 * capture in normalised 0..1 coordinates. Rendering lives in renderStrokes.ts,
 * evaluation in recognition/.
 */
export function useDrawingCanvas(options: { onStrokeEnd?: (strokes: DrawnStroke[]) => void } = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Point[][]>([]);
  const current = useRef<Point[] | null>(null);
  const activePointer = useRef<number | null>(null);
  const sizeRef = useRef(0);
  const [strokeCount, setStrokeCount] = useState(0);
  const firstInputAt = useRef<number | null>(null);
  const onStrokeEnd = useRef(options.onStrokeEnd);
  onStrokeEnd.current = options.onStrokeEnd;

  const context = () => canvasRef.current?.getContext('2d') ?? null;

  const redraw = useCallback(() => {
    const ctx = context();
    if (ctx) redrawAll(ctx, strokesRef.current, sizeRef.current);
  }, []);

  // Keep the backing store matched to CSS size × devicePixelRatio.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const size = Math.max(1, Math.round(rect.width));
      sizeRef.current = size;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        redrawAll(ctx, strokesRef.current, size);
      }
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener('orientationchange', resize);
    return () => {
      observer.disconnect();
      window.removeEventListener('orientationchange', resize);
    };
  }, []);

  const toPoint = (e: PointerEvent | React.PointerEvent): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    ];
  };

  // Native listeners (not React props) so we can use non-passive touch handling and coalesced events.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const down = (e: PointerEvent) => {
      if (activePointer.current !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      activePointer.current = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      firstInputAt.current ??= Date.now();
      current.current = [toPoint(e)];
      const ctx = context();
      if (ctx) drawSegment(ctx, current.current[0]!, current.current[0]!, sizeRef.current);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== activePointer.current || !current.current) return;
      e.preventDefault();
      const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      const ctx = context();
      for (const ev of events.length ? events : [e]) {
        const p = toPoint(ev);
        const last = current.current[current.current.length - 1]!;
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.003) continue;
        current.current.push(p);
        if (ctx) drawSegment(ctx, last, p, sizeRef.current);
      }
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== activePointer.current) return;
      activePointer.current = null;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      if (current.current && current.current.length > 0) {
        strokesRef.current = [...strokesRef.current, current.current];
        setStrokeCount(strokesRef.current.length);
        redraw();
        onStrokeEnd.current?.(strokesRef.current);
      }
      current.current = null;
    };

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    };
  }, [redraw]);

  const clear = useCallback(() => {
    strokesRef.current = [];
    current.current = null;
    firstInputAt.current = null;
    setStrokeCount(0);
    redraw();
  }, [redraw]);

  const undo = useCallback(() => {
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redraw();
  }, [redraw]);

  return {
    canvasRef,
    strokeCount,
    getStrokes: () => strokesRef.current as DrawnStroke[],
    /** ms since the first stroke began (used for measured writing time). */
    elapsedMs: () => (firstInputAt.current ? Date.now() - firstInputAt.current : 0),
    clear,
    undo,
  };
}
