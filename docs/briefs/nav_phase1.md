# Briefs Phase 1: the full product skeleton (R, N, H, E, A)

Source of truth: `docs/design/nav-ux-decisions.md` (what we adopt from Neon, what we change, and
Pablo's decisions). The full tree, hub template, naming table and journeys are in
`docs/design/product-map-neon.md` §2 to §7; the picture is `docs/design/sitemap-skeleton.html`.
Read `AGENTS.md`, `PROGRESS.md`, those two docs, `docs/ux/inventory.md` (routes, links, names)
and `src/components/ui/README.md` first. Next.js 16 differs from your training data: read
`node_modules/next/dist/docs/` before touching Next APIs.

## Common rules

- Own worktree from local `main`; `npm ci` first. Commit after each step. Code, comments,
  commits, docs in English; UI copy in Spanish (tú, direct, no hype).
- **Skeleton, not launch.** Every page in the tree exists, even empty. An empty page shows its
  own outline: H1 with the name from the naming table, one line on what it is for, the sections
  it will have (heading plus one sentence each), and one or two links that work today. **No
  "Pronto", "En preparación" or coming-soon badges**, and no fake data. Outlines make no factual
  claims, so they need no sources; anything factual still cites a source (AGENTS rule 8).
- Names: exactly the naming table (`product-map-neon.md` §6). Legal industry: "Big Law".
- Routes: use the `ROUTES` keys already on `main` (`src/components/ui/site-data.ts`, including the
  new Phase 1 keys). A key may point to a page another session builds; that is expected, do not
  add link checks that would fail on it. Only the orchestrator edits the `ROUTES` object.
- Desktop first. Mobile is parked: keep 375 px without horizontal scroll (the suite checks it),
  44 px targets, keyboard, AA, reduced motion, axe clean; no new phone navigation work.
- Fixed rules: six industries; never segment by year of degree; never name "target"
  universities; pay only from cited studies; never infer dates; postings titles only; €0;
  BYOK; no scraping; accounts 16+, any contact with adults 18+; no analytics.
- Identity v8 is closed (palette C, Newsreader + Source Sans 3, no mono, no em dashes or middle
  dots in UI text). Reuse `src/components/ui` primitives; do not edit them (request changes in
  the handover).
- Files you do not own: read only. Anything you need there goes in the handover as a request
  with the exact change; the orchestrator applies it at merge. Shared lists (`e2e/a11y.spec.ts`
  page list, `e2e/live.spec.ts`, `src/app/sitemap.ts`, `next.config.mjs`) belong to R only. Specs
  nobody owns (`polish`, `plumbing`, `motion`, `data-path`, `a11y-flows`, `perf`, `encaje*`,
  `diagnostico`, `calendario`, `art`): if your change breaks one, put the exact fix in the handover.
- Deleting files your change leaves unused is pre-approved. Ask (in the handover) before adding
  a dependency.
- Do not update visual baselines (`e2e/visual.spec.ts` snapshots); the orchestrator regenerates
  them after merging.
- Own server built from your worktree: R `next start -p 5210`, N 5220, H 5230, E 5240, A 5250
  (add 1 if held), with `BASE_URL`. Never kill other servers; never run the full suite on the
  shared 3000/3100/3250 ports. Before your last commit run, on your port: `npm run lint`,
  `npm run typecheck`, `npm run test`, and the Playwright specs you touched.
- Do not push or open PRs; the orchestrator merges. Handover `docs/handover/nav1_<r|n|h|e|a>.md`
  (25 lines max): what changed, routes added/moved/deleted, requests for files you do not own,
  checks run, open questions for Pablo.

## R Route skeleton and moves (effort high; merged first)

Owned: `src/app/(public)/preparacion/**`, `src/app/(public)/cv/**`, `src/app/(public)/practica/**`,
`src/app/(public)/semana/**`, `src/app/(public)/dev/**`, `src/app/(public)/recursos/**`,
`src/app/(public)/eventos/**`, `src/app/(public)/comunidad/**`, `src/app/(public)/contribuir/**`,
`src/app/(account)/cuenta/encaje/**`, `src/components/{cv-review,practice,library,week}/**`,
`src/lib/{cv-review,practice,week}/**`, the `PREP_GUIDES` block and `prepHref` in
`content/catalog.ts` (nothing else in that file), `next.config.mjs`, `src/app/sitemap.ts`,
`e2e/{cv,practica,practica-v2,semana,security,a11y,a11y-reduced-motion,live,library,preparacion-library,recursos-library,contribuir}.spec.ts`.

1. **Moves with 308:** `/cv` → `/preparacion/cv/revisar`, `/practica` → `/preparacion/practica-ia`,
   `/preparacion/[guia]` → `/preparacion/guias/[guia]` (update `prepHref`). Keep the CSP as it is
   (one CSP for every page; see the F1 comments in `next.config.mjs`). Update the specs you own
   to the new paths and add one redirect assertion per old path.
2. **Remove** `/semana` (page, `components/week`, `lib/week`, `e2e/semana.spec.ts`; redirect to
   `/empezar`). Other sessions remove their own references to it. `/dev/ui` and `/dev/art` call
   `notFound()` in production (keep them in dev). Delete the dead `/cuenta/encaje` folder (the
   redirect stays).
3. **New empty pages** (outline rule above): `/preparacion/cv` (CV y carta: guía, reglas por
   sector, plantillas; links to Revisar CV), `/preparacion/ejercicios`, `/preparacion/preguntas`,
   `/eventos`, `/comunidad`, `/comunidad/preguntas`, `/comunidad/practica-en-pareja` (say 18+),
   `/comunidad/asociaciones`, `/comunidad/universidades` (say it will list every university from
   the official registry, alphabetically). `/contribuir` moves into Comunidad in the nav only;
   its URL stays. `/preparacion` becomes the pillar landing for everything in Preparación.
   Build one small outline component under `src/components/outline/` (owned by you) and use it.
4. Remove "Pronto"/"En preparación" labels in the files you own. Add every new route to
   `sitemap.ts`, to the `a11y.spec.ts` page list and to `live.spec.ts`.

Done when every Preparación, Eventos and Comunidad route in the tree renders, old paths redirect,
`/semana` is gone, and your specs pass on 5210.

## N Navigation shell and search (effort high)

Owned: the rest of `src/components/ui/site-data.ts` (not the `ROUTES` object),
`src/components/ui/{Header,Footer,BottomBar,Announcement}.tsx` and their CSS and tests,
`src/components/nav/**`, `src/components/home/**`, `src/app/(public)/page.tsx` and
`home.module.css`, `e2e/{shell,header,home,home-*,mobile,ui-primitives,a11y-open-states}.spec.ts`.

1. **Nav data** in `site-data.ts`: the four pillars with their submenu items and one-line
   descriptions exactly as Neon §4 (Industrias with the six industries and Diagnóstico;
   Preparación; Oportunidades; Comunidad). One source feeds header, footer, palette and the
   bottom bar. Remove `TOOLS`, `NAV_LINKS` and every Mi semana entry.
2. **Header:** logo, four pillar menus, Buscar (Ctrl+K), Empezar, and Entrar or Mi cuenta
   depending on the session (read the session the way the account pages do; no flash of the
   wrong state if you can avoid it cheaply). Menus open on click or Enter/Space/ArrowDown only,
   close on Escape or outside click; remove the hover open (audit F9). Each item shows its
   one-line description.
3. **Footer:** the four columns in Neon §4. **Palette (Ctrl+K):** index every route in the tree,
   the six industries and their chapters, the guides; no status badges.
4. **Home:** drop Mi semana and any "Pronto" labels, point tool links to their pillar routes;
   keep the v8 look. The bottom bar shows the four pillars plus Buscar; no further mobile work.

Done when every route is reachable from the header in two clicks, labels match the naming table,
F9 is gone (spec: hover then click leaves the menu open), and your specs pass on 5220.

## H Industry hub template (effort high)

Owned: `src/app/(public)/industrias/**`, `content/industrias/**`, `src/components/industries/**`,
`src/components/guide/**`, `src/components/marketing/IndustryCard.tsx`, the `INDUSTRIES` block,
`SECTION_SLUGS` and the industry helpers (`industryHref`, `pageHref`, `getPage`, `neighbours`,
`related`) in `content/catalog.ts`, plus the one `RESOURCES` entry pointing at
`/industrias/consultoria/caso-practico`; `e2e/{consulting,banca-de-inversion,big-law,guide,industrias-compare}.spec.ts`.

1. **Chapters** in the same order in all six industries: como-funciona, subsectores, el-trabajo,
   perfiles, empresas, sueldos, proceso, then ejercicio, recursos, personas. Consultoría's
   `estrategia` content moves into `subsectores`; `caso-practico` becomes `ejercicio`. Old slugs
   redirect inside your route (`permanentRedirect`), not in `next.config.mjs`.
2. **Empty chapters** (all of private-equity, data-science, inteligencia-artificial, and the new
   ones in the three live industries) are MDX outlines: what the chapter will cover, no facts.
   Neon §3 "Qué es propio de cada industria" lists the subsectors and the exercise per industry:
   use it as the outline, not as stated facts. `sueldos` says it only shows cited studies.
3. **Hub page** with the four bands of Neon §3: header (name, one line, last review date and
   number of sources from the content front matter; no status badge), the chapters in order,
   the shared tools filtered for this industry (`?industria=<slug>` links to Encaje, Ofertas,
   Eventos, Calendario, CV y carta, Banco de preguntas, Práctica con IA, Comunidad), and the
   industry's exercise. Links may carry a parameter the target ignores today; list which ones in
   the handover.
4. `/industrias` becomes the map and comparison of the six, with no "Pronto" labels.

Done when the six hubs share one template with ten chapters each, old slugs redirect, and your
specs pass on 5230.

## E Empezar triage and the "Siguiente paso" band (effort high)

Owned: `src/app/(public)/empezar/**`, `src/components/onboarding/**` (today's `/empezar`),
`src/app/(public)/layout.tsx`, new `src/components/next-step/**` and `src/lib/next-step/**`,
`e2e/empezar.spec.ts` and a new `e2e/next-step.spec.ts`.

1. **`/empezar`**: H1 «¿En qué punto estás?», one question with three or four exits that land on
   pages that exist after this batch: no sé qué industria → Diagnóstico; ya tengo CV y busco
   ofertas → Encaje; tengo una entrevista pronto → Preparación; quiero conocer gente o clubes →
   Comunidad. Nothing is stored; no account. Keyboard and screen-reader friendly (a list of
   links or radio plus button, your call; explain why in the handover).
2. **"Siguiente paso" band**: one or two concrete actions at the end of content and tool pages,
   from a pathname → actions map in `src/lib/next-step/` (start from Neon §4's table, add every
   pillar landing and empty page from the tree; patterns such as `/industrias/[slug]/[seccion]`
   resolve to "next chapter" plus the industry's exercise). Render it from
   `(public)/layout.tsx` between the page and the footer; pages without an entry show nothing.
   Unit-test the resolver.

Done when `/empezar` routes each answer to the right page and the band appears on every page in
the map, with specs passing on 5240.

## A Account, data and alerts (effort high)

Owned: `src/app/(account)/**` except `cuenta/encaje`, `src/app/(public)/alertas/**`,
`src/app/(public)/ofertas/**`, `src/app/(public)/candidaturas/**`, `src/components/{account,alerts,postings,tracker}/**`,
`src/lib/{alerts,postings,tracker,supabase}/**`, `supabase/**`, `emails/**`,
`.github/workflows/alerts.yml`, `e2e/{account,alertas,ofertas,candidaturas,candidaturas-v2,a11y-signed-in}.spec.ts`.

1. **Drop `study_year`** (Pablo approved the destructive migration): a new migration that drops
   the column, the «Curso» field in `/cuenta/bienvenida`, types, seed, RLS tests. Never edit old
   migrations. CI `supabase-rls` is the only bench for SQL (no Docker locally): say so in the
   handover so the orchestrator watches it.
2. **Remove Mi semana** references in `/cuenta` and anywhere you own.
3. **Postings → Candidaturas with a session** (audit: «Añadir a candidaturas» always writes
   localStorage, `saved_items` is never written): signed in, save to the account
   (`applications`); signed out, keep the local board. Same for saved postings via
   `saved_items` if the table fits; otherwise describe the gap.
4. **Alerts:** a public `/alertas` page (what alerts are, link to `/entrar?next=/cuenta/alertas`
   or to `/cuenta/alertas` when signed in); weekly digest by default, sent only when there are
   new matching postings; update the unsubscribe copy that says «diario». Do not turn on
   `ALERTS_LIVE`.
5. **`/cuenta/practica`** empty page (outline rule): the practice profile and time slots, 18+
   only. Explain the gate (birth year from sign-up plus an explicit 18+ declaration); no backend
   yet.

Done when the column is gone in a new migration, signed-in saving uses the account, `/alertas`
and `/cuenta/practica` render, and your specs pass on 5250.
