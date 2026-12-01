import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "../../../../content/catalog";
import { TOPO_H, TOPO_W, topoArt } from "./topo";

const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe("topoArt", () => {
  it("is deterministic: the same slug and kind draw the same art", () => {
    expect(topoArt("consultoria", true)).toEqual(topoArt("consultoria", true));
  });

  it("draws different hills for different industries", () => {
    const shapes = INDUSTRIES.map((i) => topoArt(i.slug, true).levels[0]!.d);
    expect(new Set(shapes).size).toBe(INDUSTRIES.length);
  });

  it("a full guide has six levels and a pennant; an outline four and none", () => {
    const full = topoArt("big-law", true);
    const outline = topoArt("big-law", false);
    expect(full.levels).toHaveLength(6);
    expect(full.pennant).not.toBeNull();
    expect(outline.levels).toHaveLength(4);
    expect(outline.pennant).toBeNull();
  });

  it("levels rise from the palest to the full tint and each ring is a closed path", () => {
    for (const full of [true, false]) {
      const { levels } = topoArt("data-science", full);
      const tints = levels.map((l) => l.tint);
      expect(tints).toEqual([...tints].sort((a, b) => a - b));
      expect(tints.at(-1)).toBe(1);
      for (const l of levels) {
        expect(l.d).toMatch(/^M[^Z]+Z$/);
        expect(numbers(l.d).every(Number.isFinite)).toBe(true);
      }
    }
  });

  it("keeps the summit inside the art and the route ending on it", () => {
    for (const i of INDUSTRIES) {
      const { summit, route, levels } = topoArt(i.slug, true);
      expect(summit.x).toBeGreaterThan(TOPO_W * 0.3);
      expect(summit.x).toBeLessThan(TOPO_W * 0.7);
      expect(summit.y).toBeGreaterThan(60);
      expect(summit.y).toBeLessThan(TOPO_H / 2);
      // The route's last point is just under the summit.
      const nums = numbers(route);
      expect(nums.at(-2)).toBeCloseTo(summit.x, 0);
      // The innermost ring surrounds the summit (its bounding box contains it).
      const inner = numbers(levels.at(-1)!.d);
      const xs = inner.filter((_, k) => k % 2 === 0);
      const ys = inner.filter((_, k) => k % 2 === 1);
      expect(Math.min(...xs)).toBeLessThan(summit.x);
      expect(Math.max(...xs)).toBeGreaterThan(summit.x);
      expect(Math.min(...ys)).toBeLessThan(summit.y);
      expect(Math.max(...ys)).toBeGreaterThan(summit.y);
    }
  });
});
