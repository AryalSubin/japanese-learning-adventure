import type { Point } from '../../../types/writing';

export interface Box {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function pathLength(points: readonly Point[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) len += dist(points[i - 1]!, points[i]!);
  return len;
}

/** Resamples a polyline to `n` evenly spaced points. A single point is repeated. */
export function resample(points: readonly Point[], n: number): Point[] {
  if (points.length === 0) return [];
  if (points.length === 1) return Array.from({ length: n }, () => points[0]!);
  const total = pathLength(points);
  if (total === 0) return Array.from({ length: n }, () => points[0]!);
  const step = total / (n - 1);
  const out: Point[] = [points[0]!];
  let carried = 0;
  let prev = points[0]!;
  for (let i = 1; i < points.length && out.length < n; i++) {
    let cur = points[i]!;
    let seg = dist(prev, cur);
    while (carried + seg >= step && out.length < n) {
      const t = (step - carried) / seg;
      const p: Point = [prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t];
      out.push(p);
      prev = p;
      seg = dist(prev, cur);
      carried = 0;
    }
    carried += seg;
    prev = cur;
  }
  while (out.length < n) out.push(points[points.length - 1]!);
  return out;
}

export function boundingBox(strokes: readonly (readonly Point[])[]): Box {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of strokes) {
    for (const [x, y] of s) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (minX === Infinity) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return { minX, minY, maxX, maxY };
}

export const boxWidth = (b: Box) => b.maxX - b.minX;
export const boxHeight = (b: Box) => b.maxY - b.minY;
export const boxCenter = (b: Box): Point => [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2];
export const boxSize = (b: Box) => Math.max(boxWidth(b), boxHeight(b));

/**
 * Maps strokes from one bounding box onto another with a uniform scale
 * (centres aligned), so shape can be compared independently of size and
 * position.
 */
export function fitToBox(strokes: readonly (readonly Point[])[], from: Box, to: Box): Point[][] {
  const scale = boxSize(to) / Math.max(boxSize(from), 1e-6);
  const [fx, fy] = boxCenter(from);
  const [tx, ty] = boxCenter(to);
  return strokes.map((s) => s.map(([x, y]) => [tx + (x - fx) * scale, ty + (y - fy) * scale] as Point));
}

/** Mean distance between corresponding points of two equally sampled strokes. */
export function meanPointDistance(a: readonly Point[], b: readonly Point[]): number {
  const n = Math.min(a.length, b.length);
  if (n === 0) return Infinity;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += dist(a[i]!, b[i]!);
  return sum / n;
}

/** Symmetric mean nearest-neighbour (chamfer) distance between point clouds. */
export function chamferDistance(a: readonly Point[], b: readonly Point[]): number {
  if (a.length === 0 || b.length === 0) return Infinity;
  const oneWay = (p: readonly Point[], q: readonly Point[]) => {
    let sum = 0;
    for (const x of p) {
      let best = Infinity;
      for (const y of q) {
        const d = dist(x, y);
        if (d < best) best = d;
      }
      sum += best;
    }
    return sum / p.length;
  };
  return (oneWay(a, b) + oneWay(b, a)) / 2;
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
