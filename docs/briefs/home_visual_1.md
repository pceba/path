# Briefs: home visual pass 1 (V1 hero and lines, V2 firms and route, V3 Emprendimiento)

Pablo's visual notes after nav Phase 1 (2026-12-01). Read `AGENTS.md`, `PROGRESS.md`,
`docs/design/nav-ux-decisions.md`, `docs/design/v8-plan.md` (identity: palette C, Newsreader +
Source Sans 3, no mono, no em dashes or middle dots in UI text), `src/components/home/README.md`
and `src/components/ui/README.md` first. Next.js 16 differs from your training data: read
`node_modules/next/dist/docs/` before touching Next APIs.

## Common rules

- Own worktree from local `main`; `npm ci` first. Commit after each step. Code, comments, commits
  and docs in English; UI copy in Spanish (tú, direct, no hype).
- **Industries are no longer a fixed six.** Emprendimiento joins now and more may follow: no copy,
  art, layout or test may depend on the count ("seis", "6", six-column grids, "six covers").
- Desktop first; keep 375 px without horizontal scroll, AA contrast, keyboard, reduced motion
  (no movement), CLS about 0, axe clean, light theme only.
- Ask in the handover before adding a dependency (none should be needed). Deleting files your
  change leaves unused is pre-approved.
- Files you do not own: read only; requests go in the handover with the exact change.
- **Do not update visual baselines** (`e2e/visual.spec.ts` snapshots) or the tool screenshots in
  `ToolsSection`; the orchestrator does both after merging.
- Own server from your worktree: V1 `next start -p 5410`, V2 5420, V3 5430 (add 1 if held), with
  `BASE_URL`; a dev server, if you need one, on your port plus 1. Never touch 3000/3100/3250/3400.
  Before your last commit: `npm run lint`, `npm run typecheck`, `npm test`, and your specs on
  desktop and mobile-375.
- Do not push or open PRs. Handover `docs/handover/home1_<v1|v2|v3>.md` (20 lines max) with
  before/after screenshots at 1280 (`docs/screenshots/home1/`), checks run, requests, questions.

## V1 Hero relief and dashed lines across the home (effort high)

Owned: `src/components/home/{Hero,HeroHeadline,HomeBackdrop}.tsx`, `hero.module.css`,
`backdrop.module.css`, `src/app/(public)/page.tsx`, `home.module.css`, new
`src/components/home/relief/**` and `scripts/hero-relief/**`, `e2e/home-v7-hero.spec.ts`,
`e2e/home.spec.ts`.

1. **Remove the four entry rows** in the hero (Industrias, Encaje, Preparación, Calendario). The
   headline and lead stay on the left; check the lead does not name a number of industries.
2. **Relief illustration** on the right (stacked under the lead on narrow screens), chosen by Pablo
   as option B of the maquette board: a layered paper relief seen in perspective, floating on the
   page (no base), with the title «Recorre tu camino con Path» above it (Newsreader; «con Path» may
   take the accent). Concept: a terrain with two summits. A route climbs from «Tú» at the foot to
   the main summit, flagged as the offer; a second route crosses the saddle to the other summit, in
   sage, meaning you can move to another industry. Do not draw the five steps explicitly.
   - Build it as a **static SVG generated at build or author time** by a script you write in
     `scripts/hero-relief/` (own marching squares over a height field of two gaussian peaks plus a
     broad base and gentle noise; no d3 or other dependency). Commit the generated SVG or a TS
     module with the paths; the page must not compute it at runtime.
   - More detail than the board: about 16 to 20 terraces, each with a top face and a darker side
     wall (the extrusion), a hairline edge on each top face, stone tones rising to ink on the main
     summit and sage tones on the second summit (palette C tokens only), the route as dashes that
     follow the terraces, small flags at both summits, a start dot. Crisp at 2x, paths rounded to
     1 decimal, total SVG weight reasonable (aim under 60 KB).
   - Accessible: `role="img"` with a Spanish `<title>` and `<desc>`. Optional entrance (layers rise
     in) only without reduced motion.
3. **Dashed lines along the whole home**, not only behind the hero: the backdrop's dashed routes
   (`stroke-dasharray: 2 9`) get slightly more space between dashes (try `2 12`) and keep crossing
   each other, and they run from the hero down through every section to the closing band, quietly
   behind content (never under text at a contrast that hurts reading). One backdrop for the page,
   not one per section, without layout shift.

Done when the hero shows the relief with its title, the rows are gone, the lines run the length of
the home at 1280, and your specs pass on 5410.

## V2 Firm logos and the route section (effort high)

Owned: `src/components/marketing/{LogoWall.tsx,logos.ts,logos.test.ts,logo-wall.module.css}`,
`config/logos.yaml`, `public/logos/**`, `docs/credits.md` (logo lines only),
`src/components/home/{RouteSection.tsx,route.module.css}`, `e2e/home-v7-sections.spec.ts`.

1. **More firms, no repeats.** Today 16 logos fill four rows and some repeat. Add firms so each row
   shows distinct logos, covering every industry including the ones without a guide yet (private
   equity, data science, inteligencia artificial, emprendimiento). Follow how `config/logos.yaml`
   records each logo (official SVG from the firm's own site or press kit, source URL, date): no
   scraping beyond downloading the one official file, no logos from aggregators or Wikipedia
   unless the firm's own file links there. Keep one ink colour. If a firm has no usable official
   SVG, skip it and list it in the handover.
2. **Tighten the gap** between the logo wall and the route section heading («Desde el primer paso
   hasta la oferta»): today it is too large; use the spacing tokens.
3. **Route section: five steps**, in this order and with these titles: «Encuentra tu industria»,
   «Prepárate para los procesos», «Eventos y networking», «Aplica y sigue tus candidaturas»,
   «Recibe tu oferta». Each keeps one line of text and a link to the page that does it (Industrias,
   Preparación, Eventos, Candidaturas, and for the last one the account or Candidaturas, your call).
   Use `ROUTES` keys; no step names a number of industries.

Done when no logo repeats within a row, every industry has firms on the wall, the route has the
five steps with the gap fixed, and your specs pass on 5420.

## V3 Emprendimiento as an industry, and no fixed count (effort high)

Owned: the `INDUSTRIES` block, `IndustrySlug` and the industry helpers in `content/catalog.ts`;
new `content/industrias/emprendimiento/**`; `src/app/(public)/industrias/**`;
`src/components/{industries,compare,quiz,marketing/CoverArt.tsx,marketing/cover-art.module.css,marketing/IndustryCard.tsx,home/industries}/**`;
`src/lib/{compare,quiz}/**`; `src/components/nav/**`; `src/lib/next-step/**`;
`src/app/(public)/{empezar,comunidad,preparacion/cv,preparacion/ejercicios}/**` (count copy only);
`src/components/ui/site-data.ts` (outside `ROUTES`); specs `e2e/{guide,industrias-compare,art,diagnostico,header}.spec.ts`
and unit tests next to the files you own.

1. **Emprendimiento hub** (slug `emprendimiento`, name «Emprendimiento»), on the same template and
   ten chapters as the others (H's work: `docs/handover/nav1_h.md`), every chapter an outline with
   no facts, no review dates, `meta.ts` dates `null`. Subsectors and exercise ideas for the
   outline: startups propias, venture building, aceleradoras e incubadoras, primeros empleados en
   startups, emprendimiento social; exercise: validar una idea con un lienzo sencillo. Give it a
   cover in `CoverArt` like the others.
2. **It appears everywhere industries are listed:** header menu and palette, footer if it lists
   industries, `/industrias` map and compare, home industries section, Empezar, "Siguiente paso"
   targets. **Encaje and Diagnóstico stay as they are**: the Rust engine has no rules for it yet
   (Pablo: engine in a later batch). Make the code accept an industry without an engine mapping
   (`RustIndustry` stays the engine's list) and show nothing broken there; list where in the
   handover. No postings filter for it.
3. **Remove the fixed count** from copy and code: «seis», «6 industrias», six-wide grids, art and
   tests that assume six (`art.spec.ts` "six industries x three sizes", nav tests). Copy says
   «las industrias» or names them; layouts wrap for any count. Do not touch `Hero.tsx` or
   `RouteSection.tsx` (V1 and V2 own them).

Done when `/industrias/emprendimiento` and its ten chapters render, it shows in every industry
list, no UI text or test depends on six, Encaje and Diagnóstico still work, and your specs pass on 5430.

## After merging (orchestrator)

Regenerate the `ToolsSection` screenshots (`src/components/home/tools/capture-screens.mjs`) and the
visual baselines, once Pablo has seen the result.
