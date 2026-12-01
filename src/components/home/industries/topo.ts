/**
 * Topographic art for the folded map on the home (docs/briefs/home_industries.md). Closed contour
 * rings, one blob per level, generated from the industry slug: the same slug always draws the
 * same hills, on the server, with no client code. Colours are not decided here: each level only
 * carries `tint` (0 to 1, how far up the hill it is) and the stylesheet turns it into a mix of the
 * site tokens.
 */

/** The art's own coordinate space. The SVG slices it to the fold, so rings may bleed off. */
export const TOPO_W = 448;
export const TOPO_H = 400;

export type TopoLevel = { d: string; tint: number };

export type TopoArt = {
  full: boolean;
  levels: TopoLevel[];
  /** One dashed route climbing from the lower left to the summit. */
  route: string;
  /** Summit position, for the pennant of a full guide. */
  summit: { x: number; y: number };
  /** A small flag planted on the summit (full guides only; `null` for an outline). */
  pennant: { pole: string; flag: string } | null;
};

/** Small deterministic hash (FNV-1a) of the slug, so the art never depends on the order or count. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a tiny seeded generator returning numbers in [0, 1). */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f1 = (n: number) => n.toFixed(1);

/** A smooth closed path through the points (quadratic curves between segment midpoints). */
function closedBlob(pts: [number, number][]): string {
  const n = pts.length;
  const mid = (i: number): [number, number] => {
    const [ax, ay] = pts[i % n]!;
    const [bx, by] = pts[(i + 1) % n]!;
    return [(ax + bx) / 2, (ay + by) / 2];
  };
  const start = mid(n - 1);
  let d = `M${f1(start[0])} ${f1(start[1])}`;
  for (let i = 0; i < n; i++) {
    const m = mid(i);
    const [px, py] = pts[i]!;
    d += `Q${f1(px)} ${f1(py)} ${f1(m[0])} ${f1(m[1])}`;
  }
  return `${d}Z`;
}

const POINTS = 40;
/** Share of the accent over the paper per level, palest to the accent itself. */
const FULL_TINTS = [0.12, 0.28, 0.44, 0.62, 0.8, 1];
/** Stone levels of an outline guide: barely darker than the sheet. */
const OUTLINE_TINTS = [0.1, 0.4, 0.7, 1];

/**
 * Contours for one industry. `full` (a guide with cited content) draws six levels up to the
 * summit and a flag; an outline draws four pale stone levels and no flag.
 */
export function topoArt(slug: string, full: boolean): TopoArt {
  const rand = seeded(hash(slug));
  // The summit sits near the middle of the art, so a closed (narrow) fold, which shows only the
  // middle, still shows rings.
  const cx = TOPO_W / 2 + (rand() * 2 - 1) * 36;
  const cy = 120 + rand() * 80;
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  const p3 = rand() * Math.PI * 2;
  const tints = full ? FULL_TINTS : OUTLINE_TINTS;
  const outer = full ? 188 : 196;
  const step = full ? 30 : 40;

  const levels: TopoLevel[] = tints.map((tint, k) => {
    const r = outer - k * step;
    const pts: [number, number][] = [];
    for (let j = 0; j < POINTS; j++) {
      const a = (j / POINTS) * Math.PI * 2;
      const wobble =
        1 +
        0.14 * Math.sin(3 * a + p1 + k * 0.3) +
        0.07 * Math.sin(5 * a + p2) +
        0.03 * Math.sin(9 * a + p3 + k);
      pts.push([cx + r * wobble * Math.cos(a), cy + r * wobble * 0.85 * Math.sin(a)]);
    }
    return { d: closedBlob(pts), tint };
  });

  const x0 = cx - 150 + rand() * 60;
  const route = `M${f1(x0)} ${TOPO_H + 12}C${f1(x0 + 50)} ${f1(cy + 190)} ${f1(cx - 70)} ${f1(cy + 90)} ${f1(cx)} ${f1(cy + 4)}`;

  const pole = 24;
  const pennant = full
    ? {
        pole: `M${f1(cx)} ${f1(cy)}V${f1(cy - pole)}`,
        flag: `M${f1(cx)} ${f1(cy - pole)}h13l-3 4 3 4h-13z`,
      }
    : null;

  return { full, levels, route, summit: { x: cx, y: cy }, pennant };
}
