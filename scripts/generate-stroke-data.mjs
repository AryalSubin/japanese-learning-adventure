// Generates src/curriculum/hiragana/strokeData.generated.ts from KanjiVG.
//
// KanjiVG (https://kanjivg.tagaini.net) by Ulrich Apel, CC BY-SA 3.0.
// The generated file is an adaptation of KanjiVG data and is distributed under
// the same CC BY-SA 3.0 licence (see ASSET_CREDITS.md).
//
// The script needs network access only when regenerating; the app itself never
// fetches stroke data at runtime. Downloaded SVGs are cached in
// scripts/.kanjivg-cache so repeated runs are offline.
//
// Usage: node scripts/generate-stroke-data.mjs

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = join(root, 'scripts/.kanjivg-cache');
const outFile = join(root, 'src/curriculum/hiragana/strokeData.generated.ts');
const VIEWBOX = 109;
const SAMPLE_POINTS = 24;

const KANA = [
  ...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん',
  ...'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ',
  ...'ゃゅょっ',
];

async function loadSvg(ch) {
  const code = ch.codePointAt(0).toString(16).padStart(5, '0');
  const cached = join(cacheDir, `${code}.svg`);
  if (existsSync(cached)) return readFileSync(cached, 'utf8');
  const url = `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${code}.svg`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download ${ch} (${url}): ${res.status}`);
  const text = await res.text();
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(cached, text);
  return text;
}

function extractPaths(svg) {
  // Stroke paths are the <path> elements with ids like kvg:03042-s1, in stroke order.
  const re = /<path[^>]*id="kvg:[0-9a-f]+-s(\d+)"[^>]*d="([^"]+)"/g;
  const strokes = [];
  let m;
  while ((m = re.exec(svg))) strokes.push({ n: Number(m[1]), d: m[2] });
  strokes.sort((a, b) => a.n - b.n);
  return strokes.map((s) => s.d);
}

function tokenize(d) {
  const tokens = [];
  const re = /([MmCcSsLlHhVvQqTtZz])|(-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)/g;
  let m;
  while ((m = re.exec(d))) tokens.push(m[1] ?? Number(m[2]));
  return tokens;
}

function cubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

/** Flattens an SVG path into a dense polyline. Supports the commands KanjiVG uses. */
function flatten(d) {
  const t = tokenize(d);
  const pts = [];
  let i = 0;
  let cmd = '';
  let cur = [0, 0];
  let lastCtrl = null;
  const num = () => t[i++];
  while (i < t.length) {
    if (typeof t[i] === 'string') cmd = t[i++];
    const rel = cmd === cmd.toLowerCase();
    const base = rel ? cur : [0, 0];
    switch (cmd.toUpperCase()) {
      case 'M': {
        cur = [base[0] + num(), base[1] + num()];
        pts.push(cur);
        lastCtrl = null;
        cmd = rel ? 'l' : 'L';
        break;
      }
      case 'L': {
        cur = [base[0] + num(), base[1] + num()];
        pts.push(cur);
        lastCtrl = null;
        break;
      }
      case 'C': {
        const c1 = [base[0] + num(), base[1] + num()];
        const c2 = [base[0] + num(), base[1] + num()];
        const end = [base[0] + num(), base[1] + num()];
        for (let k = 1; k <= 16; k++) pts.push(cubic(cur, c1, c2, end, k / 16));
        lastCtrl = c2;
        cur = end;
        break;
      }
      case 'S': {
        const c1 = lastCtrl ? [2 * cur[0] - lastCtrl[0], 2 * cur[1] - lastCtrl[1]] : cur;
        const c2 = [base[0] + num(), base[1] + num()];
        const end = [base[0] + num(), base[1] + num()];
        for (let k = 1; k <= 16; k++) pts.push(cubic(cur, c1, c2, end, k / 16));
        lastCtrl = c2;
        cur = end;
        break;
      }
      case 'Z':
        lastCtrl = null;
        break;
      default:
        throw new Error(`Unsupported path command "${cmd}" in ${d}`);
    }
  }
  return pts;
}

function resample(points, n) {
  const dists = [0];
  for (let k = 1; k < points.length; k++) {
    dists.push(dists[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]));
  }
  const total = dists[dists.length - 1];
  const out = [];
  let seg = 1;
  for (let k = 0; k < n; k++) {
    const target = (total * k) / (n - 1);
    while (seg < points.length - 1 && dists[seg] < target) seg++;
    const a = points[seg - 1];
    const b = points[seg];
    const span = dists[seg] - dists[seg - 1] || 1;
    const r = Math.min(1, Math.max(0, (target - dists[seg - 1]) / span));
    out.push([a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r]);
  }
  return out;
}

const round = (v) => Math.round((v / VIEWBOX) * 1000) / 1000;

const entries = [];
for (const ch of KANA) {
  const svg = await loadSvg(ch);
  const paths = extractPaths(svg);
  if (paths.length === 0) throw new Error(`No strokes found for ${ch}`);
  const strokes = paths.map((d) => ({
    d,
    points: resample(flatten(d), SAMPLE_POINTS).map(([x, y]) => [round(x), round(y)]),
  }));
  entries.push([ch, strokes]);
  console.log(`${ch}: ${strokes.length} strokes`);
}

const body = entries
  .map(
    ([ch, strokes]) =>
      `  '${ch}': [\n${strokes
        .map((s) => `    { d: '${s.d}', points: ${JSON.stringify(s.points)} },`)
        .join('\n')}\n  ],`,
  )
  .join('\n');

writeFileSync(
  outFile,
  `// AUTO-GENERATED by scripts/generate-stroke-data.mjs. Do not edit by hand.
//
// Stroke paths derived from KanjiVG (https://kanjivg.tagaini.net),
// Copyright (C) 2009-2011 Ulrich Apel, licensed under CC BY-SA 3.0
// (https://creativecommons.org/licenses/by-sa/3.0/). This adapted data is
// distributed under the same licence.
//
// \`d\` is the original SVG path in a ${VIEWBOX}x${VIEWBOX} box; \`points\` are ${SAMPLE_POINTS}
// evenly spaced samples along the stroke, normalised to 0..1.

import type { StrokeTemplate } from '../../types/writing';

export const STROKE_VIEWBOX = ${VIEWBOX};

export const STROKE_DATA: Readonly<Record<string, readonly StrokeTemplate[]>> = {
${body}
};
`,
);
console.log(`Wrote ${entries.length} characters to ${outFile}`);
