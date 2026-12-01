# Handover: home industries, folded map (concept J v2)

Branch `claude/home-industries-map-3c0501`. Brief: `docs/briefs/home_industries.md`. Not pushed, no PR, baselines untouched.

- **Block**: `IndustriesSection` -> new `FoldedMap.tsx` (server component) + `industries.module.css`. One `li`/link per `INDUSTRIES` entry; count and chapter stops come from the catalogue (`industry.sections.length`).
- **Opening is CSS only** (`:hover`, `:focus-within`, `:has()` closes the default first fold). No client island. Closed folds tilt `rotateY(±15deg)`; open one `flex-grow: 3.6`, card fades in after 0.2 s. Reduced motion: transitions none (also forced with `!important`).
- **Art**: `topo.ts` (seeded by slug, unit-tested) draws 6 accent levels + pennant (full) or 4 dashed stone levels (outline) + one `2 6` route; tints are numbers, the CSS mixes tokens. Art SVG is a fixed 28 rem wide, centred, so a fold reveals it as it grows.
- **A11y**: link name = title + «guía completa»/«capítulos en esquema» (sr-only); the catalogue line is the link's `aria-describedby` (`hidden` span); the card is `aria-hidden`. Closed names sit on a small paper label (AA on any contour).
- **Narrow / touch** (`<48rem` or `hover: none`): stacked bands, art strip on the right, name + line on paper, no hidden content.
- **Sage out**: hero relief second summit, route and flag now use accent tints (≈62 % accent at the top vs 100 % on the main summit); `relief.module.css` + comments in `ReliefArt.tsx`. Geometry and `relief-data.ts` unchanged. The rise animation never used sage. `palette.test.ts` guards both CSS files.
- **Many industries**: closed folds `min-inline-size: 4.5rem`, one row, no wrap. At 1280 it holds to about 12 industries; between 768 and 900 px it already needs the open fold plus 6 closed folds, so from **8 industries at 768 px or ~12 at 1280** the row overflows and needs a rethink (raise the stacking breakpoint, or a 2-row sheet).
- **Tests**: `e2e/home-v7-sections.spec.ts` "industries: equal cards with photos" replaced by five `home:` tests (names/links/stops, hover + Tab + Enter, stacked bands at 375, reduced motion + stable height, axe). They run against the built home. `unit`: `topo.test.ts`, `palette.test.ts`.
- **Docs**: home README row, one line in `docs/design/nav-ux-decisions.md`.
- Screenshot: `docs/screenshots/home1/industries-folded-map-1280.png`.
- **Gotchas**: global `a:hover { translate }` is overridden on `.pleat`. `IndustryCard`/`notes.ts` stay for `/industrias`. The dev-only `/dev/home-v7` axe spec was not run here (needs `next dev`); the same section is axe-checked on the built home. Orchestrator: update baselines and watch CI.
