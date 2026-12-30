import { describe, expect, it } from "vitest";
import { trailPath } from "./trail-path";

const numbers = (d: string) => d.match(/-?[\d.]+/g)!.map(Number);
/** End point of every segment: the start, then the last pair of each curve. */
const stopsOf = (d: string) => {
  const n = numbers(d);
  const out = [[n[0], n[1]]];
  for (let i = 2; i < n.length; i += 6) out.push([n[i + 4], n[i + 5]]);
  return out;
};

describe("trailPath", () => {
  it("wide: passes through every stop and ends in the middle of the bottom edge", () => {
    const stops = [300, 700, 1100, 1500, 1700].map((y) => ({ x: 640, y }));
    const d = trailPath({ width: 1280, height: 2000, startY: 100, stops, bends: 3 });
    expect(stopsOf(d)).toEqual([[640, 100], ...stops.map((s) => [s.x, s.y]), [640, 2000]]);
  });

  it("narrow: runs down the edge without bends and crosses at the end", () => {
    const stops = [200, 500, 800].map((y) => ({ x: 26, y }));
    const d = trailPath({ width: 375, height: 1000, startY: 100, stops, bends: 3 });
    expect(stopsOf(d).slice(-2)).toEqual([
      [26, 936],
      [187.5, 1000],
    ]);
    const xs = numbers(d).filter((_, i) => i % 2 === 0);
    expect(new Set(xs.slice(0, -2))).toEqual(new Set([26]));
  });
});
