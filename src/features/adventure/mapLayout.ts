import type { Chapter, RegionTheme } from '../../types/curriculum';

/**
 * Lays out one track's world map: the road climbs from the bottom of an
 * island, switching back and forth in rows. Each chapter is a region of
 * whole rows (so its ground is one clean band of land), with the region's
 * name at its entrance and scenery scattered off the road.
 *
 * Units are map pixels at zoom 1. Pure and deterministic: the same chapters
 * always give the same world.
 */

export interface MapNode {
  lessonId: string;
  chapterId: string;
  /** Position in the whole track (0 = first lesson). */
  index: number;
  /** Position inside its chapter. */
  local: number;
  x: number;
  y: number;
}

export interface MapRegion {
  chapter: Chapter;
  /** Organic outline of the region's land. */
  shape: string;
  box: { x: number; y: number; w: number; h: number };
  /** Where the region's name is written: on the sea beside it. `left` signs end at x; `right` signs start at x. */
  sign: { x: number; y: number; side: 'left' | 'right' };
  scenery: { kind: SceneryKind; x: number; y: number; s: number }[];
}

export type SceneryKind = 'sakura' | 'house' | 'pine' | 'bamboo' | 'pagoda' | 'torii' | 'lantern' | 'peak' | 'rooftops';

export interface WorldLayout {
  width: number;
  height: number;
  nodes: MapNode[];
  regions: MapRegion[];
  /** The island under everything. */
  island: string;
  /** Smooth road through every node, bottom to top. */
  road: string;
  /** Road from the start to node i (inclusive), for the walked part. */
  roadTo: (i: number) => string;
}

const DX = 210;
/** Open sea either side of the island, where region names are written. */
const SEA = 300;
const ROW = 230;
const SIDE = 300;
const TOP = 330;
const BOTTOM = 300;
const MAX_PER_ROW = 5;

const SCENERY: Record<RegionTheme, SceneryKind[]> = {
  village: ['sakura', 'house', 'sakura', 'house', 'sakura'],
  forest: ['pine', 'bamboo', 'pine', 'pine', 'bamboo'],
  temple: ['pagoda', 'torii', 'lantern', 'pine', 'lantern'],
  mountain: ['peak', 'peak', 'pine', 'peak', 'pine'],
  city: ['rooftops', 'lantern', 'rooftops', 'house', 'lantern'],
};

/** Small seeded random. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Catmull-Rom through points, as cubic Béziers. */
export function smooth(points: readonly (readonly [number, number])[], closed = false): string {
  const n = points.length;
  if (n < 2) return n ? `M${points[0]![0]},${points[0]![1]}` : '';
  const at = (i: number) => (closed ? points[(i + n) % n]! : points[Math.max(0, Math.min(n - 1, i))]!);
  let d = `M${at(0)[0].toFixed(1)},${at(0)[1].toFixed(1)}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]!.toFixed(1)},${c1[1]!.toFixed(1)} ${c2[0]!.toFixed(1)},${c2[1]!.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return closed ? d + 'Z' : d;
}

/** A soft, hand-drawn closed shape around a box. */
function blob(box: { x: number; y: number; w: number; h: number }, seed: number, wobble: number, k = 0.32, n = 22): string {
  const rand = rng(seed);
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // Superellipse: a rounded rectangle rather than an oval, so bands meet edge to edge.
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = Math.sign(c) * Math.abs(c) ** k * (box.w / 2);
    const y = Math.sign(s) * Math.abs(s) ** k * (box.h / 2);
    const r = 1 + (rand() - 0.5) * wobble;
    pts.push([cx + x * r, cy + y * r]);
  }
  return smooth(pts, true);
}

export function layoutWorld(chapters: readonly Chapter[]): WorldLayout {
  // Each chapter gets whole rows, balanced (11 lessons → 4, 4, 3).
  const plan = chapters.map((c) => {
    const n = c.lessonIds.length;
    const rows = Math.max(1, Math.ceil(n / MAX_PER_ROW));
    const per = Math.ceil(n / rows);
    return { c, rows, per };
  });
  const totalRows = plan.reduce((a, p) => a + p.rows, 0);
  const cols = Math.max(...plan.map((p) => p.per), 3);
  const width = SEA * 2 + SIDE * 2 + (cols - 1) * DX;
  const height = TOP + BOTTOM + (totalRows - 1) * ROW;

  const nodes: MapNode[] = [];
  const regions: MapRegion[] = [];
  let row = 0;
  let index = 0;
  const yOf = (r: number) => height - BOTTOM - r * ROW;

  plan.forEach(({ c, rows, per }, ci) => {
    const rand = rng(97 + c.order * 31);
    const firstRow = row;
    c.lessonIds.forEach((lessonId, local) => {
      const r = firstRow + Math.floor(local / per);
      const inRow = local % per;
      const countInRow = Math.min(per, c.lessonIds.length - Math.floor(local / per) * per);
      const ltr = r % 2 === 0;
      // Centre short rows; gentle waves so the road never looks ruled.
      const span = (countInRow - 1) * DX;
      const start = width / 2 - span / 2;
      const pos = ltr ? inRow : countInRow - 1 - inRow;
      const x = start + pos * DX + Math.sin(index * 1.7 + c.order) * 18;
      const y = yOf(r) + Math.sin(index * 1.3 + c.order * 0.7) * 30;
      nodes.push({ lessonId, chapterId: c.id, index, local, x, y });
      index++;
    });
    row += rows;

    const top = yOf(row - 1) - ROW / 2 - (ci === plan.length - 1 ? 90 : 0);
    const bottom = yOf(firstRow) + ROW / 2 + (ci === 0 ? 80 : 0);
    const box = { x: SEA + SIDE * 0.42, y: top, w: width - 2 * SEA - SIDE * 0.84, h: bottom - top };
    // Region names sit out on the water beside their region, alternating sides.
    const side: 'left' | 'right' = ci % 2 === 0 ? 'left' : 'right';

    // Scenery: spots off the road, inside the band.
    const kinds = SCENERY[c.theme];
    const scenery: MapRegion['scenery'] = [];
    const mine = nodes.slice(nodes.length - c.lessonIds.length);
    for (let tries = 0; tries < 160 && scenery.length < 7 + rows * 2; tries++) {
      const x = box.x + 40 + rand() * (box.w - 80);
      const y = box.y + 70 + rand() * (box.h - 90);
      const clearOfRoad = mine.every((nd) => Math.hypot(nd.x - x, nd.y - y) > 120) && nodes.every((nd) => Math.hypot(nd.x - x, nd.y - y) > 105);
      const clearOfOthers = scenery.every((s) => Math.hypot(s.x - x, s.y - y) > 90);
      if (clearOfRoad && clearOfOthers) scenery.push({ kind: kinds[scenery.length % kinds.length]!, x, y, s: 0.7 + rand() * 0.45 });
    }
    scenery.sort((a, b) => a.y - b.y);

    regions.push({
      chapter: c,
      shape: blob(box, 13 + c.order * 7, 0.07),
      box,
      sign: { x: side === 'left' ? SEA + SIDE * 0.22 - 40 : width - SEA - SIDE * 0.22 + 40, y: box.y + box.h - 60, side },
      scenery,
    });
  });

  const pts = nodes.map((nd) => [nd.x, nd.y] as const);
  const startPt = [pts[0]![0], height - 60] as const;
  const endPt = [pts[pts.length - 1]![0], 70] as const;
  const road = smooth([startPt, ...pts, endPt]);
  const roadTo = (i: number) => (i < 0 ? '' : smooth([startPt, ...pts.slice(0, i + 1)]));
  // The coast: rounder than the region bands (which are clipped to it), with capes and coves.
  const island = blob({ x: SEA - 40, y: 0, w: width - 2 * SEA + 80, h: height }, 5 + chapters.length * 3, 0.13, 0.5, 30);

  return { width, height, nodes, regions, island, road, roadTo };
}

/* ── The archipelago: every track is an island in one small world ─────── */

export interface IslandPlacement {
  id: string;
  /** Top-left of the island's tile in world space. */
  x: number;
  y: number;
  layout: WorldLayout;
  /** Island centre in world space. */
  cx: number;
  cy: number;
  /** The island's land, in world space. */
  land: { x: number; y: number; w: number; h: number };
  /** Where the island's name banner floats, in world space. */
  label: { x: number; y: number };
}

export interface Archipelago {
  width: number;
  height: number;
  islands: IslandPlacement[];
  /** Sea routes between islands, in learning order (drawn under the land). */
  lanes: { from: string; to: string; d: string; mid: { x: number; y: number; angle: number } }[];
  /** The open sea in the middle, for the map's title. */
  centre: { x: number; y: number };
}

/** Land starts this far into an island's tile (the coast pushes out past the sea margin). */
const COAST = SEA - 40;
/** Sea between islands side by side: room for the region signs on both coasts. */
const GAP_X = 520;
/** Sea between islands one above the other. */
const GAP_Y = 300;

/**
 * Islands sit in a ring round an open inner sea, in the order a learner
 * meets them: three along the bottom (left to right), then back along the
 * top (right to left). Placed by their land, so tracks of any length fit.
 */
export function layoutArchipelago(worlds: readonly { id: string; chapters: readonly Chapter[] }[]): Archipelago {
  const layouts = worlds.map((w) => ({ id: w.id, layout: layoutWorld(w.chapters) }));
  const land = layouts.map((l) => ({ w: l.layout.width - 2 * COAST, h: l.layout.height }));
  // Land boxes: x of the left coast, y of the bottom.
  const boxes: { x: number; bottom: number }[] = [];
  const bottomRow = Math.min(3, land.length);
  let x = 0;
  for (let i = 0; i < bottomRow; i++) {
    boxes.push({ x, bottom: 0 });
    x += land[i]!.w + GAP_X;
  }
  const top = (i: number) => -land[i]!.h;
  if (land.length > 3) boxes.push({ x: boxes[2]!.x - 320, bottom: top(2) - GAP_Y });
  if (land.length > 4) boxes.push({ x: boxes[0]!.x + 700, bottom: top(0) - GAP_Y });
  for (let i = 5; i < land.length; i++) boxes.push({ x: boxes[i - 1]!.x - land[i]!.w - GAP_X, bottom: boxes[4]!.bottom });

  const MARGIN = 140;
  const LABEL_ROOM = 260;
  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b, i) => b.bottom - land[i]!.h));
  const islands: IslandPlacement[] = layouts.map(({ id, layout }, i) => {
    const b = boxes[i]!;
    const landX = b.x - minX + MARGIN * 2;
    const tileX = landX - COAST;
    const ty = b.bottom - land[i]!.h - minY + MARGIN + LABEL_ROOM;
    return { id, x: tileX, y: ty, layout, land: { x: landX, y: ty, w: land[i]!.w, h: land[i]!.h }, cx: tileX + layout.width / 2, cy: ty + layout.height / 2, label: { x: tileX + layout.width / 2, y: ty - 24 } };
  });
  const width = Math.max(...islands.map((s) => s.x + s.layout.width - COAST)) + MARGIN * 2;
  const height = Math.max(...islands.map((s) => s.y + s.layout.height)) + MARGIN;

  // The open sea in the middle, between the bottom and top rows.
  const centre = { x: width / 2, y: height / 2 };
  // Sea routes: a gentle arc from each island to the next, bowing towards the inner sea.
  const lanes = islands.slice(1).map((b, i) => {
    const a = islands[i]!;
    const mx = (a.cx + b.cx) / 2;
    const my = (a.cy + b.cy) / 2;
    const bx = mx + (centre.x - mx) * 0.45;
    const by = my + (centre.y - my) * 0.45;
    // Halfway along the curve, and which way it's heading there (for a boat).
    const mid = { x: 0.25 * a.cx + 0.5 * bx + 0.25 * b.cx, y: 0.25 * a.cy + 0.5 * by + 0.25 * b.cy, angle: (Math.atan2(b.cy - a.cy, b.cx - a.cx) * 180) / Math.PI };
    return { from: a.id, to: b.id, mid, d: `M${a.cx.toFixed(0)},${a.cy.toFixed(0)} Q${bx.toFixed(0)},${by.toFixed(0)} ${b.cx.toFixed(0)},${b.cy.toFixed(0)}` };
  });
  return { width, height, islands, lanes, centre };
}
