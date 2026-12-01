import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadLogos, logoBox, splitRows, svgRatio } from "./logos";
import { INDUSTRIES } from "../../../content/catalog";

const root = process.cwd();
const guides = ["consultoria", "banca-de-inversion", "big-law"]
  .flatMap((s) => {
    const dir = path.join(root, "content", "industrias", s);
    return readdirSync(dir)
      .filter((f) => /\.(mdx|ts)$/.test(f))
      .map((f) => path.join(dir, f));
  })
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

describe("logo wall data", () => {
  const logos = loadLogos();

  it("lists each firm once, with a file and an https source", () => {
    expect(logos.length).toBeGreaterThan(30);
    expect(new Set(logos.map((l) => l.id)).size).toBe(logos.length);
    for (const l of logos) {
      expect(l.sourcePage).toMatch(/^https:\/\//);
    }
    const files = readdirSync(path.join(root, "public", "logos"));
    expect(files.sort()).toEqual(logos.map((l) => `${l.id}.svg`).sort());
  });

  it("the first firms are the ones the written guides analyse", () => {
    // The first 16 (consulting, investment banking, big law) come from the guides; later ones are
    // well-known employers added so every industry is on the wall (see config/logos.yaml).
    for (const l of logos.slice(0, 16)) {
      // "Santander CIB" is written as such; "KPMG" as "KPMG España", and so on: match the first word.
      const word = l.name.split(/[s&-]/)[0]!;
      expect(guides, l.name).toContain(word);
    }
  });

  it("covers every industry on the site", () => {
    const covered = new Set(logos.map((l) => l.industry));
    for (const i of INDUSTRIES) {
      expect(covered, `no firm for ${i.slug}`).toContain(i.slug);
    }
    // Every firm belongs to an industry that exists (or is about to: emprendimiento joins in V3).
    const known = new Set<string>([...INDUSTRIES.map((i) => i.slug), "emprendimiento"]);
    for (const l of logos) expect(known, l.id).toContain(l.industry);
  });

  it("deals the firms into rows with no firm twice and every industry mixed in", () => {
    const rows = splitRows(logos, 4);
    const ids = rows.flat().map((l) => l.id);
    expect(ids.sort()).toEqual(logos.map((l) => l.id).sort());
    expect(new Set(ids).size).toBe(logos.length);
    const sizes = rows.map((r) => r.length);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    for (const r of rows) {
      // Wide enough that one row never shows the same firm twice in a wide window.
      expect(r.length).toBeGreaterThanOrEqual(8);
      // No row is dominated by one industry.
      const counts = new Map<string, number>();
      for (const l of r) counts.set(l.industry, (counts.get(l.industry) ?? 0) + 1);
      expect(Math.max(...counts.values())).toBeLessThanOrEqual(3);
      expect(counts.size).toBeGreaterThanOrEqual(5);
    }
  });

  it("splits any list evenly and keeps the order inside an industry", () => {
    const items = ["a1", "a2", "a3", "b1", "b2", "c1"].map((id) => ({ id, industry: id[0]! }));
    const rows = splitRows(items, 3);
    // Dealt industry by industry (a1 a2 a3 b1 b2 c1) one per row in turn, then mixed inside a row.
    expect(rows.map((r) => r.map((x) => x.id))).toEqual([
      ["a1", "b1"],
      ["a2", "b2"],
      ["a3", "c1"],
    ]);
    expect(splitRows([], 4)).toEqual([[], [], [], []]);
  });

  it("serves plain, self-contained SVGs", () => {
    for (const l of logos) {
      const svg = readFileSync(path.join(root, "public", "logos", `${l.id}.svg`), "utf8");
      expect(svg, l.id).not.toMatch(/<script|\son[a-z]+=|foreignObject|xlink:|href="https?:/i);
      expect(svgRatio(svg)).toBeGreaterThan(0);
    }
  });

  it("gives every mark the same area, capped in height", () => {
    const wide = logoBox(12);
    const square = logoBox(1);
    expect(square.height).toBeLessThanOrEqual(2.13); // 34 px, rounded to 0.01 rem
    expect(wide.height).toBeLessThan(square.height);
    expect(Math.abs(wide.width * wide.height - logoBox(4).width * logoBox(4).height)).toBeLessThan(
      0.2,
    );
  });
});
