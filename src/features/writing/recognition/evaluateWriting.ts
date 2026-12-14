import type {
  DrawnStroke,
  Point,
  StrokeScore,
  StrokeTemplate,
  WritingEvaluation,
  WritingIssue,
  WritingMode,
} from '../../../types/writing';
import {
  boundingBox,
  boxCenter,
  boxHeight,
  boxSize,
  boxWidth,
  chamferDistance,
  clamp01,
  dist,
  fitToBox,
  meanPointDistance,
  pathLength,
  resample,
} from './geometry';

/**
 * Approximate, template-based handwriting evaluation.
 *
 * This is NOT general handwriting recognition: it only answers "how close is
 * this drawing to the reference strokes of the character being practised?".
 * Both drawing and template live in the same normalised 0..1 square.
 *
 * - Freehand mode compares shape after aligning size and position, and
 *   reports size/position/proportion separately.
 * - Trace mode compares in place, because the learner draws over the guide.
 */

const SAMPLES = 24;
const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const ordinal = (i: number) => ORDINAL[i] ?? `${i + 1}th`;

export interface EvaluateOptions {
  mode: WritingMode;
  /** Character shown in feedback messages. */
  character: string;
}

interface Pair {
  drawn: number;
  template: number;
  cost: number;
  reversedCost: number;
}

export function evaluateWriting(
  drawnRaw: readonly DrawnStroke[],
  templates: readonly StrokeTemplate[],
  { mode, character }: EvaluateOptions,
): WritingEvaluation {
  const expected = templates.length;
  const drawn = drawnRaw.filter((s) => s.length > 0).map((s) => resample(s, SAMPLES));
  const issues: WritingIssue[] = [];

  if (drawn.length === 0) {
    return {
      score: 0,
      stars: 0,
      expectedStrokes: expected,
      drawnStrokes: 0,
      issues: [{ code: 'missing-stroke', message: `Nothing was drawn yet. ${character} has ${expected} stroke${expected === 1 ? '' : 's'}.` }],
      strokes: [],
      summary: 'Draw the character, then check it.',
    };
  }

  const templatePts = templates.map((t) => resample(t.points, SAMPLES));
  const tBox = boundingBox(templatePts);
  const dBox = boundingBox(drawn);
  const tSize = Math.max(boxSize(tBox), 0.05);

  // ── Placement: size, position, proportions ──────────────────────────────
  const sizeRatio = Math.max(boxSize(dBox), 0.01) / tSize;
  const [tcx, tcy] = boxCenter(tBox);
  const [dcx, dcy] = boxCenter(dBox);
  const centerOffset = Math.hypot(dcx - tcx, dcy - tcy);
  const aspectT = (boxWidth(tBox) + 0.08) / (boxHeight(tBox) + 0.08);
  const aspectD = (boxWidth(dBox) + 0.08) / (boxHeight(dBox) + 0.08);
  const aspectRatio = aspectD / aspectT;

  let placement = 1;
  if (sizeRatio < 0.6) {
    issues.push({ code: 'too-small', message: 'Your character is quite small. Try filling more of the square, like the model.' });
    placement -= 0.35;
  } else if (sizeRatio > 1.45) {
    issues.push({ code: 'too-large', message: 'Your character is larger than the model. Leave a little space around the edges.' });
    placement -= 0.35;
  }
  if (centerOffset > 0.14) {
    const parts = [
      dcy - tcy > 0.1 ? 'too low' : dcy - tcy < -0.1 ? 'too high' : '',
      dcx - tcx > 0.1 ? 'too far right' : dcx - tcx < -0.1 ? 'too far left' : '',
    ].filter(Boolean);
    const where = parts.length > 0 ? parts.join(' and ') : 'off-centre';
    issues.push({ code: 'off-center', message: `The character sits ${where}. Centre it in the square, like the model.` });
    placement -= 0.3;
  }
  if (expected > 1 && (aspectRatio < 0.62 || aspectRatio > 1.6)) {
    issues.push({
      code: 'proportions',
      message: aspectRatio > 1 ? 'The character is wider and flatter than the model.' : 'The character is taller and narrower than the model.',
    });
    placement -= 0.25;
  }
  placement = clamp01(placement);

  // ── Align for shape comparison ───────────────────────────────────────────
  const aligned = mode === 'freehand' ? fitToBox(drawn, dBox, tBox) : drawn;
  const norm = (d: number) => d / tSize;

  // ── Stroke matching (greedy on lowest cost) ──────────────────────────────
  const candidates: Pair[] = [];
  aligned.forEach((stroke, di) => {
    const reversed = [...stroke].reverse();
    templatePts.forEach((tpl, ti) => {
      const fwd = norm(meanPointDistance(stroke, tpl));
      const rev = norm(meanPointDistance(reversed, tpl));
      candidates.push({ drawn: di, template: ti, cost: Math.min(fwd, rev), reversedCost: rev });
    });
  });
  candidates.sort((a, b) => a.cost - b.cost);
  const usedDrawn = new Set<number>();
  const usedTemplate = new Set<number>();
  const pairs: Pair[] = [];
  for (const c of candidates) {
    if (usedDrawn.has(c.drawn) || usedTemplate.has(c.template)) continue;
    pairs.push(c);
    usedDrawn.add(c.drawn);
    usedTemplate.add(c.template);
  }
  pairs.sort((a, b) => a.drawn - b.drawn);

  // ── Per-stroke scores ────────────────────────────────────────────────────
  const strokeScores: StrokeScore[] = pairs.map((p) => {
    const stroke = aligned[p.drawn]!;
    const tpl = templatePts[p.template]!;
    const fwd = norm(meanPointDistance(stroke, tpl));
    const shape = clamp01(1 - p.cost / 0.28);
    // Direction: compare against the reversed fit, and the start→end vectors.
    const tVec: Point = [tpl[tpl.length - 1]![0] - tpl[0]![0], tpl[tpl.length - 1]![1] - tpl[0]![1]];
    const dVec: Point = [stroke[stroke.length - 1]![0] - stroke[0]![0], stroke[stroke.length - 1]![1] - stroke[0]![1]];
    const tLen = Math.hypot(...tVec);
    const dLen = Math.hypot(...dVec);
    const cos = tLen > 0.05 * tSize && dLen > 0.01 ? (tVec[0] * dVec[0] + tVec[1] * dVec[1]) / (tLen * dLen) : 1;
    const reversedFitsBetter = p.reversedCost < fwd * 0.7;
    const direction = reversedFitsBetter || cos < -0.3 ? 0 : clamp01((cos + 1) / 1.4);
    const start = clamp01(1 - norm(dist(stroke[0]!, tpl[0]!)) / 0.35);
    return { matchedTemplate: p.template, shape, direction, start };
  });

  // ── Stroke count ─────────────────────────────────────────────────────────
  const diff = drawn.length - expected;
  if (diff < 0) {
    const missing = templates.map((_, i) => i).filter((i) => !usedTemplate.has(i));
    const which = missing.map((i) => `the ${ordinal(i)}`).join(' and ');
    issues.push({
      code: 'missing-stroke',
      message: `${-diff === 1 ? 'A stroke may be missing' : `${-diff} strokes may be missing`} (${which}). ${character} has ${expected} strokes.`,
      ...(missing[0] !== undefined ? { strokeIndex: missing[0] } : {}),
    });
  } else if (diff > 0) {
    issues.push({
      code: 'extra-stroke',
      message: `You drew ${drawn.length} strokes; ${character} has ${expected}. Try joining parts that are written in one movement.`,
    });
  }
  const countScore = clamp01(1 - Math.abs(diff) / Math.max(expected, 1));

  // ── Direction, start points, order and shape issues ─────────────────────
  strokeScores.forEach((s, di) => {
    if (s.direction === 0) {
      issues.push({
        code: 'direction',
        message: `Your ${ordinal(di)} stroke seems to go the opposite way. Strokes usually run top to bottom and left to right.`,
        strokeIndex: s.matchedTemplate,
      });
    } else if (s.start < 0.35 && s.shape > 0.4) {
      issues.push({
        code: 'start-point',
        message: `Your ${ordinal(di)} stroke starts in a different place from the model. Watch the dot that marks where it begins.`,
        strokeIndex: s.matchedTemplate,
      });
    }
  });
  const outOfOrder = strokeScores.filter((s, di) => s.matchedTemplate !== di);
  if (diff === 0 && outOfOrder.length > 0) {
    const first = strokeScores.findIndex((s, di) => s.matchedTemplate !== di);
    issues.push({
      code: 'stroke-order',
      message: `Check the stroke order: your ${ordinal(first)} stroke looks like the model's ${ordinal(strokeScores[first]!.matchedTemplate)}.`,
      strokeIndex: strokeScores[first]!.matchedTemplate,
    });
  }
  strokeScores.forEach((s, di) => {
    if (s.shape < 0.45 && s.direction > 0) {
      issues.push({ code: 'shape', message: `The shape of your ${ordinal(di)} stroke differs quite a bit from the model.`, strokeIndex: s.matchedTemplate });
    }
  });

  // ── Overall shape and final score ───────────────────────────────────────
  const overall = clamp01(1 - norm(chamferDistance(aligned.flat(), templatePts.flat())) / 0.16);
  const avg = (f: (s: StrokeScore) => number) =>
    strokeScores.length === 0 ? 0 : strokeScores.reduce((sum, s) => sum + f(s), 0) / Math.max(strokeScores.length, expected);
  const orderScore = diff === 0 ? 1 - outOfOrder.length / Math.max(expected, 1) : 0.5;
  const placementWeight = mode === 'freehand' ? 0.1 : 0.05;

  const raw =
    0.32 * overall +
    0.25 * avg((s) => s.shape) +
    0.13 * countScore +
    0.1 * avg((s) => s.direction) +
    0.05 * avg((s) => s.start) +
    0.05 * orderScore +
    placementWeight * placement +
    (mode === 'trace' ? 0.05 * clamp01(1 - norm(centerOffset) / 0.4) : 0);
  // Penalise scribbles that are drastically too short or long.
  const lengthRatio = drawn.reduce((s, st) => s + pathLength(st), 0) / Math.max(templatePts.reduce((s, t) => s + pathLength(t), 0), 1e-6);
  const lengthFactor = mode === 'freehand' ? 1 : clamp01(1 - Math.max(0, Math.abs(Math.log(lengthRatio)) - 0.5));
  const score = Math.round(clamp01(raw * lengthFactor) * 100);
  const stars: WritingEvaluation['stars'] = score >= 85 ? 3 : score >= 70 ? 2 : score >= 50 ? 1 : 0;

  const summary =
    stars === 3
      ? 'Excellent! Very close to the model.'
      : stars === 2
        ? 'Good work. A few details to polish.'
        : stars === 1
          ? 'Recognisable. Look at the notes below and try again.'
          : 'Not quite yet. Watch the stroke order animation, then try again.';

  // Keep feedback focused: most important issues first, at most four.
  const priority: Record<WritingIssue['code'], number> = {
    'missing-stroke': 0, 'extra-stroke': 1, 'stroke-order': 2, direction: 3, shape: 4,
    'too-small': 5, 'too-large': 5, 'off-center': 6, proportions: 7, 'start-point': 8,
  };
  issues.sort((a, b) => priority[a.code] - priority[b.code]);

  return {
    score,
    stars,
    expectedStrokes: expected,
    drawnStrokes: drawn.length,
    issues: issues.slice(0, 4),
    strokes: strokeScores,
    summary,
  };
}
