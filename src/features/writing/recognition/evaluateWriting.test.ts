import { describe, expect, it } from 'vitest';
import { evaluateWriting } from './evaluateWriting';
import { getStrokeTemplates } from './templates';
import type { DrawnStroke, Point } from '../../../types/writing';

const strokesOf = (ch: string): DrawnStroke[] => getStrokeTemplates(ch)!.map((t) => t.points.map((p) => [p[0], p[1]] as Point));
const jitter = (strokes: DrawnStroke[], amount: number, seed = 1): DrawnStroke[] => {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * amount;
  return strokes.map((st) => st.map(([x, y]) => [x + rnd(), y + rnd()] as Point));
};
const transform = (strokes: DrawnStroke[], scale: number, dx = 0, dy = 0): DrawnStroke[] =>
  strokes.map((st) => st.map(([x, y]) => [0.5 + (x - 0.5) * scale + dx, 0.5 + (y - 0.5) * scale + dy] as Point));

describe('writing evaluation', () => {
  it('scores a faithful copy of the template highly', () => {
    for (const ch of ['あ', 'き', 'し', 'ふ', 'ぬ']) {
      const result = evaluateWriting(jitter(strokesOf(ch), 0.008), getStrokeTemplates(ch)!, { mode: 'freehand', character: ch });
      expect(result.score, ch).toBeGreaterThanOrEqual(85);
      expect(result.stars).toBe(3);
      expect(result.issues.filter((i) => i.code !== 'start-point'), ch).toHaveLength(0);
    }
  });

  it('works in trace mode', () => {
    const result = evaluateWriting(strokesOf('か'), getStrokeTemplates('か')!, { mode: 'trace', character: 'か' });
    expect(result.score).toBeGreaterThanOrEqual(90);
  });

  it('detects a missing stroke', () => {
    const drawn = strokesOf('き').slice(0, 3);
    const result = evaluateWriting(drawn, getStrokeTemplates('き')!, { mode: 'freehand', character: 'き' });
    expect(result.issues.some((i) => i.code === 'missing-stroke')).toBe(true);
    expect(result.score).toBeLessThan(90);
  });

  it('detects a reversed stroke direction', () => {
    const drawn = strokesOf('く').map((s) => [...s].reverse());
    const result = evaluateWriting(drawn, getStrokeTemplates('く')!, { mode: 'freehand', character: 'く' });
    expect(result.issues.some((i) => i.code === 'direction')).toBe(true);
  });

  it('detects wrong stroke order', () => {
    const s = strokesOf('た');
    const drawn = [s[1]!, s[0]!, s[2]!, s[3]!];
    const result = evaluateWriting(drawn, getStrokeTemplates('た')!, { mode: 'freehand', character: 'た' });
    expect(result.issues.some((i) => i.code === 'stroke-order')).toBe(true);
  });

  it('reports size and position problems in freehand mode', () => {
    const small = evaluateWriting(transform(strokesOf('あ'), 0.35, -0.25, -0.25), getStrokeTemplates('あ')!, { mode: 'freehand', character: 'あ' });
    const codes = small.issues.map((i) => i.code);
    expect(codes).toContain('too-small');
    expect(codes).toContain('off-center');
    // Shape itself is still right, so the score should stay reasonable.
    expect(small.score).toBeGreaterThan(55);

    const big = evaluateWriting(transform(strokesOf('の'), 1.7), getStrokeTemplates('の')!, { mode: 'freehand', character: 'の' });
    expect(big.issues.map((i) => i.code)).toContain('too-large');
  });

  it('gives a scribble a low score', () => {
    const scribble: DrawnStroke[] = [[[0.1, 0.9], [0.9, 0.1], [0.2, 0.2], [0.8, 0.8]]];
    const result = evaluateWriting(scribble, getStrokeTemplates('あ')!, { mode: 'freehand', character: 'あ' });
    expect(result.score).toBeLessThan(50);
    expect(result.stars).toBe(0);
  });

  it('handles an empty canvas', () => {
    const result = evaluateWriting([], getStrokeTemplates('あ')!, { mode: 'freehand', character: 'あ' });
    expect(result.score).toBe(0);
    expect(result.issues[0]?.code).toBe('missing-stroke');
  });
});
