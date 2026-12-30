export type Point = { x: number; y: number };

/** From this width on the stops sit in the middle column and the route swings between the sides. */
const WIDE = 896;

/**
 * The route as an SVG path. Wide: it swings left and right between the stages (`bends` of them)
 * and runs straight through the rest. The swing stays inside the gap between the two columns.
 * Narrow: straight down the left edge, then across to the middle in the last 64 px.
 */
export function trailPath({
  width,
  height,
  startY,
  stops,
  bends,
}: {
  width: number;
  height: number;
  startY: number;
  stops: readonly Point[];
  bends: number;
}): string {
  const wide = width >= WIDE;
  const swing = wide ? Math.min(210, width * 0.155) : 0;
  const middle = { x: width / 2, y: height };
  const last = stops.at(-1)!;
  const points = [...stops, ...(wide ? [] : [{ x: last.x, y: height - 64 }]), middle];
  const n = (v: number) => Math.round(v * 10) / 10;

  let from: Point = { x: stops[0]!.x, y: startY };
  let d = `M${n(from.x)} ${n(from.y)}`;
  points.forEach((to, i) => {
    const s = i > 0 && i <= bends ? (i % 2 ? -swing : swing) : 0;
    const half = (to.y - from.y) / 2;
    d += `C${n(from.x + s)} ${n(from.y + half)} ${n(to.x - s)} ${n(to.y - half)} ${n(to.x)} ${n(to.y)}`;
    from = to;
  });
  return d;
}
