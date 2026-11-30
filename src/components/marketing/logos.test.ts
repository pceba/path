import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadLogos, logoBox, svgRatio } from "./logos";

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

  it("lists each firm once, with a file, an https source and a guide page", () => {
    expect(logos.length).toBeGreaterThan(10);
    expect(new Set(logos.map((l) => l.id)).size).toBe(logos.length);
    for (const l of logos) {
      expect(l.sourcePage).toMatch(/^https:\/\//);
      expect(l.href).toMatch(/^\/industrias\/(consultoria|banca-de-inversion|big-law)\/empresas$/);
    }
    const files = readdirSync(path.join(root, "public", "logos"));
    expect(files.sort()).toEqual(logos.map((l) => `${l.id}.svg`).sort());
  });

  it("only shows firms the guides analyse", () => {
    for (const l of logos) {
      // "Santander CIB" is written as such; "KPMG" as "KPMG España", and so on: match the first word.
      const word = l.name.split(/[\s&-]/)[0]!;
      expect(guides, l.name).toContain(word);
    }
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
