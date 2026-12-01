import { readFileSync } from "node:fs";
import path from "node:path";
import { parseProgrammes } from "@/lib/calendar/parse";

/** One firm on the logo wall, as listed in `config/logos.yaml`. */
export type FirmLogo = {
  id: string;
  name: string;
  /** `content/industrias` slug the firm stands for, so the wall covers every industry. */
  industry: string;
  sourcePage: string;
  asset: string;
  /** Public URL of the SVG (`/logos/<id>.svg`). */
  src: string;
  /** Rendered box in rem, sized so every mark covers about the same area. */
  width: number;
  height: number;
};

type Row = Record<string, string | null>;

/** Visual area every logo gets (px²) and the tallest a mark may be (px). */
const AREA = 3000;
const MAX_H = 34;

/** Width and height (rem) for a mark with this aspect ratio: equal area, capped height. */
export function logoBox(ratio: number): { width: number; height: number } {
  let h = Math.sqrt(AREA / ratio);
  if (h > MAX_H) h = MAX_H;
  const w = h * ratio;
  const rem = (px: number) => Math.round((px / 16) * 100) / 100;
  return { width: rem(w), height: rem(h) };
}

/** One of each industry in turn (first-appearance order), so neighbours rarely share an industry. */
function interleave<T extends { industry: string }>(items: readonly T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const it of items) groups.set(it.industry, [...(groups.get(it.industry) ?? []), it]);
  const queues = [...groups.values()];
  const mixed: T[] = [];
  for (let i = 0; queues.some((q) => i < q.length); i++) {
    for (const q of queues) if (i < q.length) mixed.push(q[i]!);
  }
  return mixed;
}

/**
 * Deals the firms into `rows` rows so that no firm is in two rows: industry by industry, each firm
 * goes to the next row in turn (the pointer carries over), so every row gets its share of every
 * industry and row sizes differ by at most one. Inside a row the industries alternate.
 */
export function splitRows<T extends { industry: string }>(
  items: readonly T[],
  rows: number,
): T[][] {
  const out: T[][] = Array.from({ length: rows }, () => []);
  let next = 0;
  for (const it of [...items].sort((x, y) => firstIndex(items, x) - firstIndex(items, y))) {
    out[next++ % rows]!.push(it);
  }
  return out.map(interleave);
}

/** Position of an item's industry among the industries, in first-appearance order (stable sort key). */
function firstIndex<T extends { industry: string }>(items: readonly T[], it: T): number {
  return items.findIndex((x) => x.industry === it.industry);
}

/** Aspect ratio from the SVG's viewBox. */
export function svgRatio(svg: string): number {
  const vb = /viewBox="([^"]+)"/
    .exec(svg)?.[1]
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  if (!vb || vb.length !== 4 || !(vb[2]! > 0) || !(vb[3]! > 0)) throw new Error("no viewBox");
  return vb[2]! / vb[3]!;
}

export function parseLogos(yaml: string, readSvg: (id: string) => string): FirmLogo[] {
  // The calendar parser reads any file of this restricted shape (top-level scalars, flat maps).
  const file = parseProgrammes(yaml) as unknown as { firms?: Row[] };
  return (file.firms ?? []).map((r) => {
    const get = (k: string) => {
      const v = r[k];
      if (!v) throw new Error(`logos.yaml: ${r.id ?? "?"} has no ${k}`);
      return v;
    };
    const id = get("id");
    return {
      id,
      name: get("name"),
      industry: get("industry"),
      sourcePage: get("source_page"),
      asset: get("asset"),
      src: `/logos/${id}.svg`,
      ...logoBox(svgRatio(readSvg(id))),
    };
  });
}

/** Read at build time (the home is static); server only. */
export function loadLogos(): FirmLogo[] {
  const root = process.cwd();
  const yaml = readFileSync(path.join(root, "config", "logos.yaml"), "utf8");
  return parseLogos(yaml, (id) =>
    readFileSync(path.join(root, "public", "logos", `${id}.svg`), "utf8"),
  );
}
