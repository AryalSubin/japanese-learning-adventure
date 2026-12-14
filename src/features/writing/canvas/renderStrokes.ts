import type { DrawnStroke, Point } from '../../../types/writing';

/** Pure canvas rendering helpers. Coordinates are normalised (0..1). */

export interface InkStyle {
  color: string;
  /** Line width as a fraction of the canvas size. */
  width: number;
}

export const DEFAULT_INK: InkStyle = { color: '#2a2622', width: 0.038 };

export function clearCanvas(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.clearRect(0, 0, size, size);
}

export function drawStroke(ctx: CanvasRenderingContext2D, stroke: DrawnStroke, size: number, ink: InkStyle = DEFAULT_INK): void {
  if (stroke.length === 0) return;
  ctx.strokeStyle = ink.color;
  ctx.fillStyle = ink.color;
  ctx.lineWidth = ink.width * size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (stroke.length === 1) {
    const [x, y] = stroke[0]!;
    ctx.beginPath();
    ctx.arc(x * size, y * size, (ink.width * size) / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(stroke[0]![0] * size, stroke[0]![1] * size);
  // Quadratic smoothing through midpoints for a brush-like line.
  for (let i = 1; i < stroke.length - 1; i++) {
    const p = stroke[i]!;
    const next = stroke[i + 1]!;
    ctx.quadraticCurveTo(p[0] * size, p[1] * size, ((p[0] + next[0]) / 2) * size, ((p[1] + next[1]) / 2) * size);
  }
  const last = stroke[stroke.length - 1]!;
  ctx.lineTo(last[0] * size, last[1] * size);
  ctx.stroke();
}

export function drawSegment(ctx: CanvasRenderingContext2D, a: Point, b: Point, size: number, ink: InkStyle = DEFAULT_INK): void {
  ctx.strokeStyle = ink.color;
  ctx.lineWidth = ink.width * size;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a[0] * size, a[1] * size);
  ctx.lineTo(b[0] * size, b[1] * size);
  ctx.stroke();
}

export function redrawAll(ctx: CanvasRenderingContext2D, strokes: readonly DrawnStroke[], size: number, ink?: InkStyle): void {
  clearCanvas(ctx, size);
  for (const s of strokes) drawStroke(ctx, s, size, ink);
}
