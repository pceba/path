import type { IndustrySlug } from "../../../content/catalog";

/**
 * Cover art generator: one deterministic composition per industry, as plain data.
 * The same shapes render in the DOM (tokens through CSS classes) and in OG images (literal
 * colours), so the art is defined once. No randomness at render time: everything derives from
 * a hash of the slug, so server, client and OG always agree.
 *
 * Language: the Path symbol's single step (up, across, up) ending in a lit dot, over a quiet
 * grid. No clip art, people or logos.
 */

export const COVER_VIEWBOX = { w: 320, h: 200 } as const;

export type CoverSize = "hero" | "card" | "thumb";
export const COVER_SIZES: readonly CoverSize[] = ["hero", "card", "thumb"];

/** Semantic colour roles; palettes map them to tokens (web) or literals (OG). */
export type CoverRole =
  "ink" | "inkSoft" | "mid" | "soft" | "surface" | "accent" | "accentSoft" | "edge" | "grid";

type Base = {
  fill?: CoverRole;
  stroke?: CoverRole;
  sw?: number;
  dash?: string;
  /** 1 = every size, 2 = hero and card, 3 = hero only. */
  lvl: 1 | 2 | 3;
};
export type CoverShape = Base &
  (
    | { k: "rect"; x: number; y: number; w: number; h: number; r?: number }
    | { k: "circle"; cx: number; cy: number; r: number }
    | { k: "path"; d: string }
  );

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Small LCG: the same sequence on server and client. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const n = (v: number) => Math.round(v * 10) / 10;

/** Indexed read that cannot be undefined (the generators only index what they built). */
function at<T>(list: readonly T[], i: number): T {
  const v = list[i];
  if (v === undefined) throw new Error(`cover: index ${i} out of range`);
  return v;
}

type Opts = Partial<Omit<Base, "lvl">> & { lvl?: Base["lvl"] };
const style = (o: Opts) => ({
  fill: o.fill,
  stroke: o.stroke,
  sw: o.sw,
  dash: o.dash,
  lvl: o.lvl ?? 1,
});

const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  o: Opts & { r?: number } = {},
): CoverShape => ({
  k: "rect",
  x: n(x),
  y: n(y),
  w: n(w),
  h: n(h),
  r: o.r,
  ...style(o),
});
const circ = (cx: number, cy: number, r: number, o: Opts = {}): CoverShape => ({
  k: "circle",
  cx: n(cx),
  cy: n(cy),
  r: n(r),
  ...style(o),
});
const path = (d: string, o: Opts = {}): CoverShape => ({ k: "path", d, ...style(o) });

/** The symbol's step: from (x0,y0) to (x1,y1) in `steps` moves of up, then across. */
export function stairs(x0: number, y0: number, x1: number, y1: number, steps = 2): string {
  let d = `M${n(x0)} ${n(y0)}`;
  for (let i = 1; i <= steps; i++) {
    d += `V${n(y0 + ((y1 - y0) * i) / steps)}H${n(x0 + ((x1 - x0) * i) / steps)}`;
  }
  return d;
}

export const gridShapes = (): CoverShape[] => [
  ...[40, 80, 120, 160].map((y) => path(`M0 ${y}H320`, { stroke: "grid", sw: 1, lvl: 3 })),
  ...[64, 128, 192, 256].map((x) => path(`M${x} 0V200`, { stroke: "grid", sw: 1, lvl: 3 })),
];

/** The lit end of a path: a dot with a soft halo. */
const lit = (cx: number, cy: number, r = 6): CoverShape[] => [
  circ(cx, cy, r * 1.9, { fill: "accentSoft", lvl: 2 }),
  circ(cx, cy, r, { fill: "accent" }),
];

type Gen = (rnd: () => number) => CoverShape[];

/** Banca de inversión: bars that climb in steps, a deal line stepping above them. */
const bars: Gen = (rnd) => {
  const base = [34, 50, 46, 74, 94, 118, 144];
  const hs = base.map((h) => h + Math.round((rnd() - 0.5) * 14));
  const out: CoverShape[] = [];
  hs.forEach((h, i) => {
    out.push(
      rect(40 + i * 36, 176 - h, 24, h, {
        r: 3,
        fill: i === hs.length - 1 ? "accent" : i > 3 ? "ink" : "mid",
        lvl: i < 3 ? 2 : 1,
      }),
    );
  });
  const tops = hs.map((h, i) => ({ x: 52 + i * 36, y: 176 - h - 16 }));
  const first = at(tops, 0);
  const last = at(tops, tops.length - 1);
  let d = `M${first.x} ${first.y}`;
  for (const t of tops.slice(1)) d += `H${t.x}V${t.y}`;
  out.push(path(d, { stroke: "ink", sw: 2, lvl: 2 }));
  out.push(path("M28 176H300", { stroke: "mid", sw: 1.5 }));
  out.push(...lit(last.x, last.y, 5));
  return out;
};

/** Consultoría: a 2x2 framework, bubbles placed by the seed, a step into the top-right quadrant. */
const matrix: Gen = (rnd) => {
  const out: CoverShape[] = [
    rect(64, 28, 192, 144, { r: 6, fill: "soft" }),
    rect(160, 28, 96, 72, { r: 6, fill: "accentSoft" }),
    path("M160 28V172M64 100H256", { stroke: "mid", sw: 1.5 }),
  ];
  const at = (qx: number, qy: number, r: number) => ({
    x: 64 + qx * 96 + r + 6 + rnd() * (84 - 2 * r),
    y: 28 + qy * 72 + r + 6 + rnd() * (60 - 2 * r),
  });
  const bl = at(0, 1, 9);
  const tl = at(0, 0, 12);
  const br = at(1, 1, 14);
  const end = at(1, 0, 11);
  out.push(circ(tl.x, tl.y, 12, { fill: "ink", lvl: 2 }));
  out.push(circ(br.x, br.y, 14, { fill: "inkSoft", lvl: 2 }));
  out.push(path(stairs(bl.x, bl.y - 9, end.x - 11, end.y, 2), { stroke: "ink", sw: 2, lvl: 2 }));
  out.push(circ(bl.x, bl.y, 9, { fill: "mid" }));
  out.push(...lit(end.x, end.y, 11));
  return out;
};

/** Big Law: a colonnade on stepped foundations, one column picked by the seed lit. */
const pillars: Gen = (rnd) => {
  const litCol = Math.floor(rnd() * 5);
  const out: CoverShape[] = [
    path("M52 76L160 30L268 76Z", { fill: "ink" }),
    rect(52, 84, 216, 10, { r: 2, fill: "mid", lvl: 2 }),
  ];
  [76, 118, 160, 202, 244].forEach((x, i) =>
    out.push(rect(x - 9, 102, 18, 52, { r: 3, fill: i === litCol ? "accent" : "inkSoft" })),
  );
  out.push(rect(52, 156, 216, 8, { r: 2, fill: "mid" }));
  out.push(rect(44, 164, 232, 6, { r: 2, fill: "inkSoft", lvl: 2 }));
  out.push(rect(36, 170, 248, 6, { r: 2, fill: "ink" }));
  return out;
};

/** Private equity: slabs stacked and shifted by the seed, a dashed exit line above. */
const layers: Gen = (rnd) => {
  const shifts = [0, 1, 2].map(() => Math.round((rnd() - 0.5) * 24));
  const top = 160 + at(shifts, 2);
  const roles: CoverRole[] = ["mid", "inkSoft", "accent"];
  const out: CoverShape[] = [];
  [132, 100, 68].forEach((cy, i) => {
    const cx = 160 + at(shifts, i);
    out.push(
      path(`M${cx} ${cy - 30}L${cx + 86} ${cy}L${cx} ${cy + 30}L${cx - 86} ${cy}Z`, {
        fill: at(roles, i),
      }),
    );
    out.push(
      path(
        `M${cx - 86} ${cy}L${cx} ${cy + 30}L${cx + 86} ${cy}V${cy + 12}L${cx} ${cy + 42}L${cx - 86} ${cy + 12}Z`,
        { fill: "edge", lvl: 2 },
      ),
    );
  });
  out.push(path(`M${top} 36V18`, { stroke: "mid", sw: 1.5, dash: "3 4", lvl: 2 }));
  out.push(...lit(top, 12, 5));
  return out;
};

/** Data science: a noisy scatter and its stepwise fit (a regression tree). */
const scatter: Gen = (rnd) => {
  const out: CoverShape[] = [path("M32 176H296M32 176V20", { stroke: "mid", sw: 1.5 })];
  for (let i = 0; i < 34; i++) {
    const x = 36 + (i / 33) * 248;
    const y = 160 - (i / 33) * 112 + (rnd() - 0.5) * 56;
    out.push(
      circ(x, Math.min(172, Math.max(24, y)), 2.5 + rnd() * 3, {
        fill: i % 7 === 0 ? "accent" : "inkSoft",
        lvl: i % 3 === 0 ? 1 : 2,
      }),
    );
  }
  out.push(path(stairs(36, 160, 284, 48, 5), { stroke: "accent", sw: 2.5 }));
  out.push(...lit(284, 48, 5));
  return out;
};

/** Inteligencia artificial: a small network, nodes nudged by the seed, one path lit. */
const network: Gen = (rnd) => {
  const xs = [52, 132, 212, 280];
  const counts = [3, 4, 3, 1];
  const spans = [88, 120, 88, 0];
  const nodes = xs.map((x, li) => {
    const count = at(counts, li);
    const span = at(spans, li);
    return Array.from({ length: count }, (_, i) => {
      const y = count === 1 ? 100 : 100 - span / 2 + (span / (count - 1)) * i;
      return { x, y: n(y + (count === 1 ? 0 : (rnd() - 0.5) * 8)) };
    });
  });
  const litIdx = [1, 1, 1, 0];
  const out: CoverShape[] = [];
  nodes.forEach((layer, li) => {
    const next = nodes[li + 1];
    if (!next) return;
    layer.forEach((a, ai) =>
      next.forEach((b, bi) => {
        if (at(litIdx, li) === ai && at(litIdx, li + 1) === bi) return;
        out.push(path(`M${a.x} ${a.y}L${b.x} ${b.y}`, { stroke: "mid", sw: 1, lvl: 3 }));
      }),
    );
  });
  for (let li = 0; li < 3; li++) {
    const a = at(at(nodes, li), at(litIdx, li));
    const b = at(at(nodes, li + 1), at(litIdx, li + 1));
    out.push(path(`M${a.x} ${a.y}L${b.x} ${b.y}`, { stroke: "accent", sw: 2.5 }));
  }
  nodes.flat().forEach((p, i) => {
    out.push(circ(p.x, p.y, 7, { fill: "surface", stroke: "ink", sw: 2, lvl: i % 2 ? 2 : 1 }));
  });
  litIdx.forEach((idx, li) => {
    const p = at(at(nodes, li), idx);
    out.push(circ(p.x, p.y, li === 3 ? 9 : 7, { fill: "accent" }));
  });
  return out;
};

/** Emprendimiento: one idea that grows. Circles of rising size stand on a ground line, each a stage. */
const venture: Gen = (rnd) => {
  const nudge = () => Math.round((rnd() - 0.5) * 8);
  const radii = [9, 15, 25, 36];
  const xs = [46, 102, 170, 236];
  const ys = [148, 126, 100, 72].map((y) => y + nudge());
  const roles: CoverRole[] = ["mid", "inkSoft", "ink", "accent"];
  const out: CoverShape[] = [path("M24 176H296", { stroke: "mid", sw: 1.5 })];
  xs.forEach((x, i) => {
    const y = at(ys, i);
    const r = at(radii, i);
    out.push(path(`M${x} ${y + r}V176`, { stroke: "mid", sw: 1.5, dash: "3 4", lvl: 2 }));
  });
  const route = xs.map((x, i) => `${i ? "L" : "M"}${x} ${at(ys, i)}`).join("");
  out.push(path(route, { stroke: "accent", sw: 2, dash: "2 6", lvl: 2 }));
  xs.forEach((x, i) => {
    const y = at(ys, i);
    const r = at(radii, i);
    if (i === xs.length - 1) out.push(circ(x, y, r * 1.4, { fill: "accentSoft", lvl: 2 }));
    out.push(circ(x, y, r, { fill: at(roles, i) }));
  });
  return out;
};

const GENERATORS: Record<IndustrySlug, Gen> = {
  "banca-de-inversion": bars,
  consultoria: matrix,
  "big-law": pillars,
  "private-equity": layers,
  "data-science": scatter,
  "inteligencia-artificial": network,
  emprendimiento: venture,
};

export const COVER_SLUGS = Object.keys(GENERATORS) as IndustrySlug[];

const STROKE_SCALE: Record<CoverSize, number> = { hero: 1, card: 1.15, thumb: 1.9 };
const MAX_LEVEL: Record<CoverSize, 1 | 2 | 3> = { hero: 3, card: 2, thumb: 1 };

/** Deterministic shapes for one industry at one size (thumb keeps only the key shapes, bolder). */
export function coverShapes(slug: IndustrySlug, size: CoverSize = "hero"): CoverShape[] {
  const all = [...gridShapes(), ...GENERATORS[slug](seeded(hashSeed(slug)))];
  return all
    .filter((s) => s.lvl <= MAX_LEVEL[size])
    .map((s) => (s.sw ? { ...s, sw: n(s.sw * STROKE_SCALE[size]) } : s));
}
