#!/usr/bin/env node
/**
 * Hero relief generator (home visual pass 1, V1).
 *
 * Builds the layered paper relief of the home hero as plain data: a height field with two summits
 * (a broad base, two gaussian peaks, a foothill and gentle noise), cut into terraces with our own
 * marching squares, extruded in perspective, plus two routes that follow the terraces. The output
 * is a TypeScript module (`src/components/home/relief/relief-data.ts`) that the page renders as a
 * static inline SVG: nothing here runs at request time or in the browser.
 *
 *   node scripts/hero-relief/generate.mjs            write the module
 *   node scripts/hero-relief/generate.mjs --check    exit 1 if the module on disk is stale
 *
 * No dependencies. The seed is fixed, so the output is deterministic. Read README.md next to this
 * file for the pipeline and the knobs.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, "../../src/components/home/relief/relief-data.ts");

// --- Knobs -------------------------------------------------------------------------------------

const N = 220; // grid points per side (cells = N - 1)
const LEVELS = 18; // terraces
const T_FIRST = 0.07; // height of the lowest cut, as a share of the main summit
const T_LAST = 0.9; // height of the highest cut
const VIEW_W = 640; // SVG user units across
const PAD = 10; // padding inside the viewBox
const WORLD_W = 100; // ground extent (x) in world units
const WORLD_D = 92; // ground extent (y, away from the viewer)
const DZ = 2.2; // thickness of one terrace in world units
const PITCH = (44 * Math.PI) / 180; // camera elevation above the horizon
const CAMERA_DIST = 210; // camera distance, world units (smaller = stronger perspective)
const RDP_TOL = 0.28; // polyline simplification, in SVG units
const MIN_LOOP_AREA = 6; // drop terrace specks smaller than this (SVG units squared)
const SEED = 20261201;

/** The two summits and the start of the main route, in terrain coordinates (0..1, v away). */
const SUMMIT_MAIN = { u: 0.66, v: 0.56 };
const SUMMIT_SIDE = { u: 0.2, v: 0.6 };
const START = { u: 0.5, v: 0.1 };

// --- Small helpers -----------------------------------------------------------------------------

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth value noise on a lattice of `cells` x `cells` random values, in 0..1 coordinates. */
function makeNoise(cells, seed) {
  const r = rng(seed);
  const n = cells + 2;
  const lat = Array.from({ length: n * n }, () => r() * 2 - 1);
  const s = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * cells;
    const y = v * cells;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = s(x - i);
    const fy = s(y - j);
    const at = (a, b) => lat[(b % n) * n + (a % n)];
    const top = at(i, j) * (1 - fx) + at(i + 1, j) * fx;
    const bot = at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx;
    return top * (1 - fy) + bot * fy;
  };
}

const gauss = (u, v, cu, cv, su, sv) =>
  Math.exp(-0.5 * (((u - cu) / su) ** 2 + ((v - cv) / sv) ** 2));

const round1 = (n) => Math.round(n * 10) / 10;

// --- Height field ------------------------------------------------------------------------------

const warp = makeNoise(5, SEED);
const warp2 = makeNoise(5, SEED + 1);
const detail = makeNoise(13, SEED + 2);
const detail2 = makeNoise(29, SEED + 3);

function rawHeight(u0, v0) {
  // A gentle domain warp keeps the contours from looking like perfect ovals.
  const u = u0 + 0.035 * warp(u0, v0);
  const v = v0 + 0.035 * warp2(u0, v0);
  const base = gauss(u, v, 0.43, 0.52, 0.3, 0.22) * 0.22;
  const main = gauss(u, v, SUMMIT_MAIN.u, SUMMIT_MAIN.v, 0.14, 0.12) * 0.8;
  const side = gauss(u, v, SUMMIT_SIDE.u, SUMMIT_SIDE.v, 0.115, 0.1) * 0.56;
  const hill = gauss(u, v, 0.82, 0.38, 0.09, 0.08) * 0.2;
  const shoulder = gauss(u, v, 0.45, 0.3, 0.11, 0.07) * 0.08;
  return base + main + side + hill + shoulder + detail(u0, v0) * 0.014 + detail2(u0, v0) * 0.005;
}

const field = new Float64Array(N * N); // field[j * N + i], i along u, j along v
for (let j = 0; j < N; j++) {
  for (let i = 0; i < N; i++) {
    field[j * N + i] = rawHeight(i / (N - 1), j / (N - 1));
  }
}
const peak = Math.max(...field);
for (let k = 0; k < field.length; k++) field[k] /= peak;
// Close every contour: the outer ring is below the lowest cut.
for (let i = 0; i < N; i++) {
  field[i] = 0;
  field[(N - 1) * N + i] = 0;
  field[i * N] = 0;
  field[i * N + N - 1] = 0;
}

const hAt = (i, j) => field[j * N + i];
const thresholds = Array.from(
  { length: LEVELS },
  (_, k) => T_FIRST + (k * (T_LAST - T_FIRST)) / (LEVELS - 1),
);

/** Bilinear height at terrain coordinates. */
function heightUV(u, v) {
  const x = Math.min(Math.max(u, 0), 1) * (N - 1);
  const y = Math.min(Math.max(v, 0), 1) * (N - 1);
  const i = Math.min(Math.floor(x), N - 2);
  const j = Math.min(Math.floor(y), N - 2);
  const fx = x - i;
  const fy = y - j;
  return (
    hAt(i, j) * (1 - fx) * (1 - fy) +
    hAt(i + 1, j) * fx * (1 - fy) +
    hAt(i, j + 1) * (1 - fx) * fy +
    hAt(i + 1, j + 1) * fx * fy
  );
}

/** Number of cuts at or below the height: 0 (under the first terrace) .. LEVELS. */
function levelOf(h) {
  let k = 0;
  while (k < LEVELS && h >= thresholds[k]) k++;
  return k;
}

// --- Marching squares --------------------------------------------------------------------------

/**
 * Closed contours of `field >= t`, as loops of terrain coordinates, counter-clockwise (the
 * inside is on the left of every segment). Each grid edge crossing has one id, so loops are
 * stitched without comparing floats. The saddle cases are resolved with the cell centre value.
 */
function contours(t) {
  // Edge ids: horizontal edge (i,j)-(i+1,j) is 2*(j*N+i); vertical edge (i,j)-(i,j+1) is +1.
  const hEdge = (i, j) => 2 * (j * N + i);
  const vEdge = (i, j) => 2 * (j * N + i) + 1;
  const next = new Map(); // edge id -> next edge id (oriented)
  const point = new Map(); // edge id -> [u, v]

  const cross = (id, ax, ay, bx, by) => {
    if (point.has(id)) return;
    const a = hAt(ax, ay);
    const b = hAt(bx, by);
    const f = (t - a) / (b - a);
    point.set(id, [(ax + (bx - ax) * f) / (N - 1), (ay + (by - ay) * f) / (N - 1)]);
  };

  for (let j = 0; j < N - 1; j++) {
    for (let i = 0; i < N - 1; i++) {
      const a = hAt(i, j) >= t;
      const b = hAt(i + 1, j) >= t;
      const c = hAt(i + 1, j + 1) >= t;
      const d = hAt(i, j + 1) >= t;
      const idx = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0);
      if (idx === 0 || idx === 15) continue;
      // The four edges of the cell: bottom, right, top, left.
      const E = [hEdge(i, j), vEdge(i + 1, j), hEdge(i, j + 1), vEdge(i, j)];
      cross(E[0], i, j, i + 1, j);
      cross(E[1], i + 1, j, i + 1, j + 1);
      cross(E[2], i, j + 1, i + 1, j + 1);
      cross(E[3], i, j, i, j + 1);
      const centre = (hAt(i, j) + hAt(i + 1, j) + hAt(i + 1, j + 1) + hAt(i, j + 1)) / 4 >= t;
      /** Segments as [from, to] over E indices, inside on the left. */
      const table = {
        1: [[0, 3]],
        2: [[1, 0]],
        3: [[1, 3]],
        4: [[2, 1]],
        5: centre
          ? [
              [0, 1],
              [2, 3],
            ]
          : [
              [0, 3],
              [2, 1],
            ],
        6: [[2, 0]],
        7: [[2, 3]],
        8: [[3, 2]],
        9: [[0, 2]],
        10: centre
          ? [
              [3, 0],
              [1, 2],
            ]
          : [
              [1, 0],
              [3, 2],
            ],
        11: [[1, 2]],
        12: [[3, 1]],
        13: [[0, 1]],
        14: [[3, 0]],
      };
      for (const [from, to] of table[idx]) next.set(E[from], E[to]);
    }
  }

  const loops = [];
  const seen = new Set();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop = [];
    let id = start;
    while (!seen.has(id)) {
      seen.add(id);
      loop.push(point.get(id));
      id = next.get(id);
      if (id === undefined) break;
    }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}

// --- Projection --------------------------------------------------------------------------------

const sinP = Math.sin(PITCH);
const cosP = Math.cos(PITCH);

/** Terrain (u, v) and world height z to a camera-plane point (not yet fitted to the viewBox). */
function projectRaw(u, v, z) {
  const x = (u - 0.5) * WORLD_W;
  const y = (v - 0.5) * WORLD_D;
  const up = y * sinP + z * cosP;
  const depth = CAMERA_DIST + y * cosP - z * sinP;
  return [(CAMERA_DIST * x) / depth, (-CAMERA_DIST * up) / depth];
}

// Fit: every top face and every wall bottom, plus room under the front edge for the start label.
let minX = Infinity;
let maxX = -Infinity;
let minY = Infinity;
let maxY = -Infinity;
const allLoops = []; // { level, uv: [[u,v]...] }
for (let k = 0; k < LEVELS; k++) {
  for (const loop of contours(thresholds[k])) allLoops.push({ level: k + 1, uv: loop });
}
for (const { level, uv } of allLoops) {
  for (const [u, v] of uv) {
    for (const z of [level * DZ, (level - 1) * DZ]) {
      const [x, y] = projectRaw(u, v, z);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
}
const FLAG_ROOM = 34; // units above the main summit for the flag and its label, before scaling
const scale = (VIEW_W - 2 * PAD) / (maxX - minX);
const flagRoom = FLAG_ROOM;
const LABEL_ROOM = 30;
const VIEW_H = Math.ceil((maxY - minY) * scale + 2 * PAD + flagRoom + LABEL_ROOM);
const offX = PAD - minX * scale;
const offY = PAD + flagRoom - minY * scale;

function toView(u, v, z) {
  const [x, y] = projectRaw(u, v, z);
  return [x * scale + offX, y * scale + offY];
}

// --- Geometry output ---------------------------------------------------------------------------

/** A closed ring: split at the point farthest from the first, simplify both halves. */
function rdpRing(ring, tol) {
  let far = 0;
  let best = -1;
  for (let i = 1; i < ring.length; i++) {
    const d = Math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]);
    if (d > best) {
      best = d;
      far = i;
    }
  }
  const a = rdp(ring.slice(0, far + 1), tol);
  const b = rdp([...ring.slice(far), ring[0]], tol);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

function rdp(points, tol) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    const [ax, ay] = points[s];
    const [bx, by] = points[e];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1e-9;
    let worst = 0;
    let at = -1;
    for (let i = s + 1; i < e; i++) {
      const [px, py] = points[i];
      const dist = Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
      if (dist > worst) {
        worst = dist;
        at = i;
      }
    }
    if (worst > tol && at > 0) {
      keep[at] = 1;
      stack.push([s, at], [at, e]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Path data with a relative lineto chain; deltas come from the rounded positions (no drift). */
function pathData(points, close) {
  const r = points.map(([x, y]) => [round1(x), round1(y)]);
  let d = `M${r[0][0]} ${r[0][1]}`;
  let prev = r[0];
  const parts = [];
  for (let i = 1; i < r.length; i++) {
    const dx = round1(r[i][0] - prev[0]);
    const dy = round1(r[i][1] - prev[1]);
    if (dx === 0 && dy === 0) continue;
    parts.push(`${dx} ${dy}`);
    prev = r[i];
  }
  if (parts.length) d += `l${parts.join(" ")}`;
  return close ? `${d}z` : d;
}

const polyArea = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
};

function inside(poly, u, v) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Highest cell near a summit: the real top of that bump after the noise. */
function peakNear(sum, radius) {
  let best = { h: -1, u: sum.u, v: sum.v };
  const r = Math.round(radius * (N - 1));
  const ci = Math.round(sum.u * (N - 1));
  const cj = Math.round(sum.v * (N - 1));
  for (let j = cj - r; j <= cj + r; j++) {
    for (let i = ci - r; i <= ci + r; i++) {
      const h = hAt(i, j);
      if (h > best.h) best = { h, u: i / (N - 1), v: j / (N - 1) };
    }
  }
  return best;
}
const topMain = peakNear(SUMMIT_MAIN, 0.06);
const topSide = peakNear(SUMMIT_SIDE, 0.05);

// A loop is "main" when it holds the main summit but not the side one, "side" for the reverse;
// the loops under the saddle hold both (or neither) and stay stone.
const layersByLevel = new Map();
let loopCount = 0;
for (const { level, uv } of allLoops) {
  const hasMain = inside(uv, topMain.u, topMain.v);
  const hasSide = inside(uv, topSide.u, topSide.v);
  const kind = hasMain && !hasSide ? "main" : hasSide && !hasMain ? "side" : "base";
  const screen = uv.map(([u, v]) => toView(u, v, level * DZ));
  const simple = rdpRing(screen, RDP_TOL);
  if (simple.length < 3) continue;
  if (polyArea(simple) < MIN_LOOP_AREA && kind === "base") continue;
  // Wall: the loop dropped by one terrace, measured at the loop centroid (perspective).
  const cu = uv.reduce((s, p) => s + p[0], 0) / uv.length;
  const cv = uv.reduce((s, p) => s + p[1], 0) / uv.length;
  const drop = toView(cu, cv, (level - 1) * DZ)[1] - toView(cu, cv, level * DZ)[1];
  const layer = layersByLevel.get(level) ?? { level, loops: [], runs: [] };
  layer.loops.push({
    id: `l${loopCount++}`,
    d: pathData(simple, true),
    // The first terrace is also the slab the whole relief floats on: a little thicker.
    lift: round1(level === 1 ? drop * 1.7 : drop),
    kind,
  });
  layersByLevel.set(level, layer);
}

// --- Routes ------------------------------------------------------------------------------------

class Heap {
  constructor() {
    this.a = [];
  }
  push(item) {
    const a = this.a;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
  get size() {
    return this.a.length;
  }
}

const SLOPE_COST = 24;
const BACK_COST = 900;
const MIN_RUN = 1; // samples a route must stay on a terrace before it counts as a step (1 = exact)
const MIN_ROUTE_H = thresholds[0] + 0.012;

/** Cells on a slope that faces away from the viewer hide the route behind the terraces. */
const backFacing = (i, j) => BACK_COST * Math.max(0, hAt(i, j - 1) - hAt(i, j + 1));

/** Cheapest way over the terrain between two cells: gentle slopes win, so routes traverse. */
function leastCost(from, to, extra = backFacing) {
  const idx = (i, j) => j * N + i;
  const dist = new Float64Array(N * N).fill(Infinity);
  const prev = new Int32Array(N * N).fill(-1);
  const heap = new Heap();
  const s = idx(from.i, from.j);
  dist[s] = 0;
  heap.push([0, s]);
  const goal = idx(to.i, to.j);
  while (heap.size) {
    const [d, at] = heap.pop();
    if (d > dist[at]) continue;
    if (at === goal) break;
    const ai = at % N;
    const aj = (at - ai) / N;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const bi = ai + di;
        const bj = aj + dj;
        if (bi < 1 || bj < 1 || bi >= N - 1 || bj >= N - 1) continue;
        const hb = hAt(bi, bj);
        if (hb < MIN_ROUTE_H) continue;
        const len = Math.hypot(di, dj);
        const slope = (Math.abs(hb - hAt(ai, aj)) / len) * (N - 1);
        const cost = len * (1 + SLOPE_COST * slope * slope) + extra(bi, bj);
        const nd = d + cost;
        const b = idx(bi, bj);
        if (nd < dist[b]) {
          dist[b] = nd;
          prev[b] = at;
          heap.push([nd, b]);
        }
      }
    }
  }
  const out = [];
  for (let at = goal; at !== -1; at = prev[at]) {
    const i = at % N;
    out.push([i / (N - 1), (at - i) / N / (N - 1)]);
  }
  return out.reverse();
}

const cell = ({ u, v }) => ({ i: Math.round(u * (N - 1)), j: Math.round(v * (N - 1)) });

/** Moving-average smoothing with fixed ends, then an even resample (step in terrain units). */
function smoothPath(pts, passes, step) {
  let p = pts;
  for (let n = 0; n < passes; n++) {
    p = p.map((q, i) => {
      if (i === 0 || i === p.length - 1) return q;
      let su = 0;
      let sv = 0;
      let c = 0;
      for (let k = -5; k <= 5; k++) {
        const w = p[Math.min(Math.max(i + k, 0), p.length - 1)];
        su += w[0];
        sv += w[1];
        c++;
      }
      return [su / c, sv / c];
    });
  }
  const out = [p[0]];
  let carry = 0;
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1];
    const [x1, y1] = p[i];
    const seg = Math.hypot(x1 - x0, y1 - y0);
    let at = step - carry;
    while (at <= seg) {
      out.push([x0 + ((x1 - x0) * at) / seg, y0 + ((y1 - y0) * at) / seg]);
      at += step;
    }
    carry = seg - (at - step);
  }
  out.push(p[p.length - 1]);
  return out;
}

/**
 * Turns a ground path into drawable runs: one polyline per terrace the route walks across and a
 * short vertical riser wherever it climbs a wall. Runs carry the terrace they belong to (the
 * painting order), and the stroke offset that keeps the dashes continuous across runs. A riser is
 * painted after its terrace wall and before its top face, so a wall that faces away from the
 * viewer hides it and one that faces the viewer shows it, with no visibility test.
 */
function buildRoute(ground) {
  const levels = ground.map(([u, v]) => Math.max(1, levelOf(heightUV(u, v))));
  // Ignore flicker: a level held for only a few samples is absorbed by the longer neighbour.
  for (let changed = true; changed;) {
    changed = false;
    const spans = [];
    for (let i = 0; i < levels.length; i++) {
      const tail = spans[spans.length - 1];
      if (tail && tail.level === levels[i]) tail.end = i;
      else spans.push({ level: levels[i], start: i, end: i });
    }
    for (let n = 1; n < spans.length - 1; n++) {
      const sp = spans[n];
      if (sp.end - sp.start + 1 >= MIN_RUN) continue;
      const prev = spans[n - 1];
      const nextSpan = spans[n + 1];
      const into = prev.end - prev.start >= nextSpan.end - nextSpan.start ? prev : nextSpan;
      for (let i = sp.start; i <= sp.end; i++) levels[i] = into.level;
      changed = true;
      break;
    }
  }
  const runs = [];
  let cur = null;
  let travelled = 0;
  let last = null;
  const lengthTo = (p) => {
    if (last) travelled += Math.hypot(p[0] - last[0], p[1] - last[1]);
    last = p;
  };
  const flush = () => {
    if (cur && cur.pts.length > 1) runs.push(cur);
    cur = null;
  };
  let lastGround = null;
  for (let i = 0; i < ground.length; i++) {
    const [u, v] = ground[i];
    const level = levels[i];
    const here = toView(u, v, level * DZ);
    if (cur && cur.level !== level) {
      // One riser per terrace crossed, each on the wall of the higher one of the pair.
      const [gu, gv] = lastGround;
      const prevLevel = cur.level;
      flush();
      const dir = Math.sign(level - prevLevel);
      for (let l = prevLevel; l !== level; l += dir) {
        const from = toView(gu, gv, l * DZ);
        const to = toView(gu, gv, (l + dir) * DZ);
        const rise = {
          kind: "riser",
          level: Math.max(l, l + dir),
          pts: [from, to],
          start: travelled,
        };
        lengthTo(from);
        lengthTo(to);
        runs.push(rise);
      }
      cur = { kind: "tread", level, pts: [toView(gu, gv, level * DZ), here], start: travelled };
      lengthTo(here);
    } else if (!cur) {
      cur = { kind: "tread", level, pts: [here], start: travelled };
      lengthTo(here);
    } else {
      cur.pts.push(here);
      lengthTo(here);
    }
    lastGround = [u, v];
  }
  flush();
  return runs;
}

const startCell = (() => {
  // Walk up the front of the terrain from START until the first terrace is under foot.
  for (let j = 1; j < N - 1; j++) {
    const i = Math.round(START.u * (N - 1));
    if (hAt(i, j) >= MIN_ROUTE_H + 0.01) return { i, j: j + 4 };
  }
  throw new Error("no start cell");
})();
const startUV = { u: startCell.i / (N - 1), v: startCell.j / (N - 1) };

/**
 * Control points (terrain coordinates) of the two routes. Each is a smooth curve through them,
 * laid on the terrain: it crosses the terraces wherever the contours cross it, so the dots climb
 * the walls as steps. The main route zigzags up the front of the main summit; the second runs
 * over the saddle between the summits.
 */
const MAIN_POINTS = [
  startUV,
  { u: 0.47, v: 0.25 },
  { u: 0.72, v: 0.33 },
  { u: 0.8, v: 0.4 },
  { u: 0.74, v: 0.5 },
  topMain,
];
const SIDE_POINTS = [
  topMain,
  { u: 0.6, v: 0.47 },
  { u: 0.46, v: 0.5 },
  { u: 0.31, v: 0.55 },
  topSide,
];

/** Catmull-Rom curve through the points, as a dense polyline. */
function spline(points) {
  const p = [points[0], ...points, points[points.length - 1]];
  const out = [];
  for (let i = 1; i < p.length - 2; i++) {
    for (let t = 0; t < 1; t += 0.02) {
      const t2 = t * t;
      const t3 = t2 * t;
      const at = (k) =>
        0.5 *
        (2 * p[i][k] +
          (-p[i - 1][k] + p[i + 1][k]) * t +
          (2 * p[i - 1][k] - 5 * p[i][k] + 4 * p[i + 1][k] - p[i + 2][k]) * t2 +
          (-p[i - 1][k] + 3 * p[i][k] - 3 * p[i + 1][k] + p[i + 2][k]) * t3);
      out.push([at("u"), at("v")]);
    }
  }
  out.push([points[points.length - 1].u, points[points.length - 1].v]);
  return out;
}

const mainGround = smoothPath(spline(MAIN_POINTS), 2, 0.004);
const sideGround = smoothPath(spline(SIDE_POINTS), 2, 0.004);

function routeOut(ground, tag) {
  const runs = buildRoute(ground);
  return runs.map((r, n) => ({
    id: `${tag}${n}`,
    level: r.level,
    kind: r.kind,
    d: pathData(rdp(r.pts, 0.22), false),
    offset: round1(r.start),
  }));
}
const mainRuns = routeOut(mainGround, "a");
const sideRuns = routeOut(sideGround, "b");

for (const [route, runs] of [
  ["main", mainRuns],
  ["side", sideRuns],
]) {
  for (const run of runs) {
    const layer = layersByLevel.get(run.level);
    if (!layer) throw new Error(`route run on a missing terrace ${run.level}`);
    layer.runs.push({ route, kind: run.kind, id: run.id, d: run.d, offset: run.offset });
  }
}

// --- Markers -----------------------------------------------------------------------------------

const levelTop = (u, v) => Math.max(1, levelOf(heightUV(u, v)));
const mark = (p) => {
  const [x, y] = toView(p.u, p.v, levelTop(p.u, p.v) * DZ);
  return { x: round1(x), y: round1(y) };
};
const markers = {
  start: mark(startUV),
  main: mark(topMain),
  side: mark(topSide),
};

// --- Write -------------------------------------------------------------------------------------

const layers = [...layersByLevel.values()].sort((a, b) => a.level - b.level);
const data = { width: VIEW_W, height: VIEW_H, levels: LEVELS, layers, markers };

const body = `/**
 * GENERATED by scripts/hero-relief/generate.mjs. Do not edit by hand; run
 * \`node scripts/hero-relief/generate.mjs\` after changing the script.
 *
 * Geometry of the home hero relief in SVG user units: terraces (top-face loops with the drop of
 * their side wall) and route runs, in painting order, plus the markers (start, two summits).
 */
export type ReliefKind = "base" | "main" | "side";
export type ReliefLoop = { id: string; d: string; lift: number; kind: ReliefKind };
export type ReliefRun = {
  route: "main" | "side";
  /** A riser climbs a wall (painted under the terrace top), a tread walks over the top. */
  kind: "tread" | "riser";
  id: string;
  d: string;
  offset: number;
};
export type ReliefLayer = { level: number; loops: ReliefLoop[]; runs: ReliefRun[] };
export type ReliefPoint = { x: number; y: number };
export type ReliefData = {
  width: number;
  height: number;
  levels: number;
  layers: ReliefLayer[];
  markers: { start: ReliefPoint; main: ReliefPoint; side: ReliefPoint };
};

export const RELIEF: ReliefData = ${JSON.stringify(data)};
`;

if (process.argv.includes("--check")) {
  let disk = "";
  try {
    disk = readFileSync(OUT, "utf8");
  } catch {
    /* missing: stale */
  }
  // The file on disk is formatted by prettier; compare the data only.
  const norm = (s) => s.replace(/\s+/g, "");
  if (norm(disk) !== norm(body)) {
    console.error("relief-data.ts is stale: run node scripts/hero-relief/generate.mjs");
    process.exit(1);
  }
  console.log("relief-data.ts is up to date");
} else {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, body);
  const kb = (Buffer.byteLength(body) / 1024).toFixed(1);
  console.log(
    `${layers.length} terraces, ${layers.reduce((n, l) => n + l.loops.length, 0)} loops, ` +
      `${mainRuns.length + sideRuns.length} route runs, ${kb} KB, viewBox ${VIEW_W}x${VIEW_H}`,
  );
  console.log(
    `heights: main ${topMain.h.toFixed(2)}, side ${topSide.h.toFixed(2)}, ` +
      `saddle ${Math.min(...sideGround.map(([u, v]) => heightUV(u, v))).toFixed(2)}`,
  );
}
