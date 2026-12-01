# Brief: home industries block as a folded map (concept J, "Mapa plegado")

Pablo chose this on 2026-12-01 after five rounds of options in a design session (A to J, then
variants). He picked **J v2, "the original"**: a paper map folded like an accordion, one fold per
industry, one fold opened at a time. He rejected the variants that made it flatter or moved the
text out of the folds (grid sheet, strip plus legend, coordinate index, continuous relief,
territories, labelled folds, ruler, fixed card), so build the original faithfully. Visual
reference: `docs/design/mockups/home-industries-j.html` (open it in a browser; the hex values in it
are palette C, the build uses tokens).

Read first: `AGENTS.md`, `PROGRESS.md`, `docs/design/v8-plan.md` (identity: palette C,
Newsreader + Source Sans 3, no mono, no em dashes or middle dots in UI text, light only),
`docs/design/nav-ux-decisions.md` ("Home visual pass 1"), `src/components/home/README.md`.
Next.js 16 differs from your training data: read `node_modules/next/dist/docs/` before touching
Next APIs.

## Two decisions that go with it

1. **Only the main green.** Pablo: «en vez de usar el verde amarillento, usa solo el verde
   principal y sus gradientes». No `--color-support` (sage, `#b9c46a`) in this block: every green
   is `--color-accent` (`#0f5f5a`) mixed toward the paper (`color-mix(in oklab,
var(--color-accent) N%, var(--color-surface))`). No new tokens; `tokens.css` stays as it is.
2. **The same applies to the hero relief** («esto también aplica a la colina principal de arriba
   de la página»): the second summit, its route and its flag stop using sage and use lighter
   tints of the accent, so the main summit (offer) still reads as the darkest.

## What to build

`IndustriesSection` keeps its heading «Una guía detallada por cada industria» and is rebuilt as:

- **Head**: h2 left, lead right on wide screens. Lead: keep the current one («Escritas a mano y
  con fuentes: cómo funciona cada industria, quién contrata en España y cuándo abre sus
  procesos.») unless Pablo approves «Escritas a mano y con fuentes. Despliega un pliego para ver
  de qué va cada industria.» (open question 1).
- **Map sheet**: a frame with a 1 px rule border, sunken paper background, four L-shaped corner
  marks (2 px, control-border colour). Inside, a `ul` of folds in a row (flex), one `li` per
  industry from `INDUSTRIES`, in catalogue order. Nothing depends on the count.
- **Fold (closed)**: the whole fold is the link to the hub (`industryHref(slug)`). It is tilted in
  3D alternately (`rotateY(±15deg)`, origin on the inner edge, `perspective` on the row) with a
  crease shade (a soft dark-to-clear gradient from the fold edge, stronger on odd folds). Its
  background is the industry's own topographic art (below). The name runs vertically from the
  bottom (`writing-mode: vertical-rl` rotated 180deg), Newsreader 500, with a status dot before it:
  filled accent for a full guide, ring in muted ink for an outline.
- **Fold (open)**: one fold is open at a time. It grows (`flex-grow` about 3.6), flattens
  (`rotateY(0)`), loses its crease shade, hides the vertical name and shows a card at the bottom on
  surface paper: status line («Guía completa» in accent, or «Capítulos en esquema» in muted), the
  name (Newsreader, about `--text-xl`), the catalogue `line`, a **chapter route** (one stop per
  entry in `industry.sections`: solid accent line and filled stops for a full guide, dashed line
  and hollow stops for an outline) and «Abrir la guía →». The first industry is open by default.
- **Opening**: hover and keyboard focus open a fold. Prefer CSS only (`:hover`, `:focus-within`,
  and `:has()` on the row to close the default when another fold is hovered or focused), so the
  section stays a server component. If CSS alone is not reliable, a tiny client island that only
  toggles a `data-open` index is acceptable; say why in the handover.
- **Topographic art per fold**: closed contour rings (blobs from a few summed sines), generated
  deterministically from the slug at render time on the server (or at build time), never on the
  client. Full guide: about six levels from the palest accent tint up to the accent itself, a
  hairline edge, a small light pennant on the summit. Outline: about four stone levels with dashed
  edges, no pennant. Plus one dashed route line (route ink, `2 6` dashes) climbing to the summit,
  matching the backdrop lines. The art is decorative (`aria-hidden`).
- **Below the sheet**: a legend row («Leyenda», «Guía completa», «Capítulos en esquema», each with
  a tiny contour swatch), a small black and white scale bar (decorative), and the existing link
  «Ver el mapa de industrias» (`ROUTES.industries`).
- **Motion**: about 0.6 s ease-out for the grow and flatten; the card fades in after 0.2 s. No
  overshoot on the fold itself (Pablo wants it calm). Under `prefers-reduced-motion` there are no
  transitions (the tilt may stay, it is static).
- **Narrow screens (below about 48 rem, and on `hover: none`)**: no 3D and no hidden content. The
  folds stack vertically as horizontal bands, alternating crease shades, each band showing status
  dot, name and the catalogue line over a strip of its art; the whole band is the link. No
  horizontal scroll at 375 px.
- **Many industries**: closed folds have a minimum width (about 4.5 rem). If they no longer fit
  (roughly more than 9 at 1200 px), the sheet wraps into a second row of folds rather than
  shrinking text (open question 2).

### Hero relief (decision 2)

In `src/components/home/relief/relief.module.css`, `.terrace[data-kind="side"]`, the second
route's strokes and `.flag[data-kind="other"] .pennant` switch from `--color-support` to the
accent mixed toward the paper, capped lighter than the main summit (for example the side summit
tops out around 60 % accent where the main one reaches 100 %). Update the comments in
`ReliefArt.tsx` ("support on the second summit") and `scripts/hero-relief/README.md` if it
mentions sage. Geometry does not change; do not regenerate `relief-data.ts`.

## Files likely touched

- `src/components/home/industries/IndustriesSection.tsx`, `industries.module.css`, new
  `FoldedMap.tsx` (or similar) and `topo.ts` (seeded contour paths, unit-tested).
- `src/components/home/industries/notes.ts` stays: `/industrias` and `GuideHero` still use the
  photos. The home no longer imports `IndustryCard` (it stays for `/industrias`).
- `src/components/home/relief/relief.module.css`, `ReliefArt.tsx` (comments only).
- `e2e/home-v7-sections.spec.ts` (replace "industries: equal cards with photos"),
  `e2e/home-v7-hero.spec.ts` only if it asserts sage.
- `src/components/home/README.md` (industries row), `docs/design/nav-ux-decisions.md` (one line:
  folded map chosen, main green only).
- Do not update visual baselines; the orchestrator does that after merging.

## Acceptance checks

1. One link per industry in `INDUSTRIES`, each to its hub; the count comes from the catalogue
   (adding an industry to the catalogue adds a fold with no other change).
2. Each link's accessible name is the industry title plus «guía completa» or «capítulos en
   esquema» (visually hidden where the dot carries it); no «Pronto» anywhere.
3. Hover or Tab onto a fold opens it and closes the previously open one; focus is always visible;
   Enter follows the link.
4. The chapter route has as many stops as `industry.sections`, never a hard-coded 10.
5. No `--color-support` and no sage hex in the industries block or the hero relief CSS.
6. 375 px: stacked bands, no horizontal scroll, all names and lines visible without hover.
7. Reduced motion: no transitions in the section. CLS about 0 (the row has a fixed height on
   desktop). axe clean, AA contrast for every text on its background (card text sits on surface
   paper, never directly on contours).
8. No em dashes or middle dots in UI text; copy in Spanish (tú).
9. `npm run verify` passes (or the usual chain); CI green after the orchestrator pushes.

## Open questions for Pablo

1. Lead: keep the current one, or the new «Despliega un pliego...» line (it reads oddly on touch,
   where nothing unfolds)?
2. With many more industries: wrap into a second row (proposed) or let closed folds get thinner?
3. «Capítulos en esquema» as the status words for outline guides: fine, or another wording?
4. Sage (`--color-support`) now leaves the home hero and this block. Should it also go from the
   rest of the site (logo dark variant, other uses), or only here?

## Pablo's answers (2026-12-01)

1. Lead: keep the current one.
2. Many industries: **one row, closed folds get thinner** (not a second row). Keep names legible:
   set a minimum fold width and say in the handover from how many industries it would need a
   rethink.
3. «Capítulos en esquema» for outline guides: yes.
4. Sage leaves the home hero relief (including its entrance animation) and this block only; the
   rest of the site keeps it for now.

## Session rules

Own worktree from local `main`, `npm ci` first; owned files are the ones under "Files likely
touched". Server `next start -p 5610` with `BASE_URL`, never 3000/3100/3250/3400. Do not update
visual baselines. Before the last commit: lint, typecheck, unit tests, `npx prettier --check .`
and your specs on desktop and mobile-375. Handover `docs/handover/home_industries.md` (20 lines
max) with a 1280 screenshot in `docs/screenshots/home1/`. Do not push or open a PR.
