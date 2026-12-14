/** A point in normalised drawing space (0..1 on both axes). */
export type Point = readonly [number, number];

export interface StrokeTemplate {
  /** SVG path data in the KanjiVG 109×109 coordinate space (for rendering/animation). */
  d: string;
  /** Evenly spaced samples along the stroke, normalised to 0..1. */
  points: readonly Point[];
}

/** A stroke drawn by the learner, in normalised coordinates. */
export type DrawnStroke = readonly Point[];

export type WritingMode = 'trace' | 'freehand';

export type WritingIssueCode =
  | 'too-large'
  | 'too-small'
  | 'off-center'
  | 'proportions'
  | 'missing-stroke'
  | 'extra-stroke'
  | 'direction'
  | 'start-point'
  | 'stroke-order'
  | 'shape';

export interface WritingIssue {
  code: WritingIssueCode;
  message: string;
  /** Index of the template stroke this issue concerns, when applicable. */
  strokeIndex?: number;
}

export interface StrokeScore {
  /** Template stroke index this drawn stroke was matched to. */
  matchedTemplate: number;
  shape: number;
  direction: number;
  start: number;
}

export interface WritingEvaluation {
  /** Overall score 0..100. */
  score: number;
  /** 0..3 stars derived from the score. */
  stars: 0 | 1 | 2 | 3;
  expectedStrokes: number;
  drawnStrokes: number;
  issues: WritingIssue[];
  strokes: StrokeScore[];
  /** A short summary sentence for the learner. */
  summary: string;
}
