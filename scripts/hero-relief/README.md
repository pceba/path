# scripts/hero-relief

Generates the layered paper relief of the home hero as data
(`src/components/home/relief/relief-data.ts`), rendered by `ReliefArt.tsx` as a static inline SVG.
No dependencies; the seed is fixed, so the output is deterministic.

```powershell
node scripts/hero-relief/generate.mjs           # write the module (then: npx prettier --write src/components/home/relief)
node scripts/hero-relief/generate.mjs --check   # exit 1 if the module on disk is stale
```

Pipeline:

1. **Height field**: a broad base, two gaussian summits (main and side), a foothill, a shoulder,
   a domain warp and two octaves of value noise, on a 220 x 220 grid. Left and right the field is
   eased to zero over `EDGE_FADE` (20 % of the width), so the lowest terraces end inside the grid
   with a natural outline instead of a straight wall where a foothill used to meet the grid edge;
   the outer ring is forced to zero so every contour closes.
2. **Terraces**: 18 cuts between 7 % and 90 % of the main summit, each traced with our own
   marching squares (saddle cells resolved with the centre value; loops stitched by grid-edge id).
3. **Perspective**: a pinhole camera (44 degrees above the horizon); each loop is projected at
   its terrace height, simplified (Ramer-Douglas-Peucker, 0.28 units) and written as relative
   path data rounded to 1 decimal. The side wall is the same loop dropped by one terrace
   (`lift`), drawn darker by the stylesheet.
4. **Routes**: Catmull-Rom curves through control points, laid on the terrain. Each is cut into
   _treads_ (on a terrace top) and _risers_ (up a wall), tagged with their terrace and with the
   dash offset that keeps the dots even. Painting order is: wall, risers, top, treads, so a wall
   that faces away hides its riser with no visibility test.
5. **Markers**: start dot and the two summit flags, at the height of their terrace.

Colours are not in the data: each terrace only carries its height (`--tone`), and
`relief.module.css` mixes site tokens. To change the look, edit the knobs at the top of
`generate.mjs` (`LEVELS`, `PITCH`, `DZ`, summit positions, `MAIN_POINTS`, `SIDE_POINTS`).
