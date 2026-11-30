import { readFileSync } from "node:fs";
import path from "node:path";
import { parseProgrammes } from "@/lib/calendar/parse";

/** One firm on the logo wall, as listed in `config/logos.yaml`. */
export type FirmLogo = {
  id: string;
  name: string;
  row: 1 | 2;
  href: string;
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
    const row = get("row");
    if (row !== "1" && row !== "2") throw new Error(`logos.yaml: ${id} row must be 1 or 2`);
    return {
      id,
      name: get("name"),
      row: row === "1" ? 1 : 2,
      href: get("href"),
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
