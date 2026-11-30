# Briefs P1-P5: roll the v7/v8 look out to the whole site (five parallel sessions)

Plan: `docs/design/home-v7-plan.md` Phase 3 and "Ideas to add"; the reference is the v8 home on
local `main` (`src/app/(public)/page.tsx`, `src/components/home/`): Newsreader display titles,
Source Sans 3 text, palette C (light only), the wide container (`--page-wide`, `--gutter-fluid`),
hairline rules, paper grain, the dashed route line as the signature, calm spring motion. Read
`AGENTS.md`, `PROGRESS.md`, `docs/design/v8-plan.md` (decisions and taste), `src/components/ui/README.md`
and the README of every folder you own first. Next.js 16 differs from your training data: read
`node_modules/next/dist/docs/` before touching Next APIs.

Goal per page: it looks like the same product as the home, answers "what do I do next?" above the
fold, and loses nothing it does today (every feature, link, empty state, error state and test
keeps working).

Common rules:

- Own worktree from local `main`; `npm ci` first. **No push**, no new npm dependencies, commit
  after each step. UI copy in Spanish (tú, direct, no hype), no em dashes, no middle dots, no
  mono fonts; code, comments, commits, docs in English. Tokens only, no new colours; palette C is
  final.
- **Pages use the wide layout**: `<Shell wide>` (or the page's equivalent) so header and footer
  line up. Reading text stays at a comfortable measure inside it (about 68ch); wide is for
  layout, not for long lines.
- **Compose the U1 primitives; never restyle a primitive locally.** P1 owns `src/components/ui/`
  and restyles the shared ones (PageHeader, Card, Callout, EmptyState, Tabs, FilterBar...) for
  everyone; the other sessions use them as they are and list needed primitive changes as requests.
- 375 px without horizontal scroll, AA contrast, keyboard complete, 44 px targets, motion off
  under `prefers-reduced-motion`, CLS 0. Never infer dates; postings have titles only.
- **Delete what your change makes unused** (components, CSS, icons, specs, screenshots) in the
  same branch (Pablo approved this in general).
- Edit only your owned files. Specs you own are listed; if a spec outside your list breaks because
  of a copy or structure change, fix only the assertion that names your page and list it.
- Own server: P1 `next start -p 5010`, P2 5020, P3 5030, P4 5040, P5 5050 (add 1 if held), with
  `BASE_URL`. Never kill other servers.
- Checks, in the background with a fresh log:
  `npm run typecheck && npm run lint && npm run format:check && npm test && npm run build && node scripts/bundle-budget.mjs && npx playwright test`.
  Do not regenerate visual baselines (the orchestrator does it after merging).
- Handover `docs/handover/p3_<p1..p5>.md` (20 lines max): what changed, what you deleted,
  requests, checks; light screenshots at 375 and 1280 of every page you own in
  `docs/screenshots/p3-<id>/`.

## P1 Shell and primitives: header, footer, page header, shared surfaces (effort high)

Owned: `src/components/ui/` (all primitives, `site-data.ts`, `README.md`), `src/components/nav/`,
`src/styles/globals.css`, `src/app/(public)/layout.tsx`, `src/app/(public)/dev/ui/page.tsx`,
`e2e/header.spec.ts`, `e2e/shell.spec.ts`, `e2e/mobile.spec.ts`, `e2e/ui-primitives.spec.ts`,
`e2e/polish.spec.ts`.

1. **Footer** in the home's language: Newsreader titles for the link groups, hairline rules, the
   dashed route line as the divider above it, the compass rose wordmark, a short **"Quién hay
   detrás"** note (open source, made by one person in Spain, link to the GitHub repo
   `https://github.com/pceba/path`), no trust badges, legal links. Compact at 375 px.
2. **Header** polish: the active section is marked (current route), menus and the phone sheet
   match the new type and spacing; keep the three buttons (Registrarse, Iniciar sesión, Empezar)
   and every spec green.
3. **PageHeader** becomes the standard top of every inner page: small eyebrow (section), a
   Newsreader display title, a lead paragraph (max about 60ch), optional actions row, optional
   aside slot on the right on wide screens (art, photo or a stat). Sizes stay as an API. Restyle
   Card, Callout, EmptyState, Tabs, FilterBar, Segmented, Timeline, Stat so they match the home
   (hairlines over heavy borders, Newsreader for card titles, quieter fills). Document the
   pattern in `src/components/ui/README.md` with a "how to build an inner page" section.
4. A reusable **`RouteDivider`** primitive (the dashed route line with a dot, decorative,
   `aria-hidden`) for section breaks, as suggested in "Ideas to add".

## P2 Industries: hub and guide pages (effort high)

Owned: `src/app/(public)/industrias/**`, `src/components/guide/`, `src/components/industries/`,
`src/components/compare/`, `src/components/art/` (only industry covers), `e2e/industrias*.spec.ts`,
`e2e/guide.spec.ts`, `e2e/banca-de-inversion.spec.ts`, `e2e/big-law.spec.ts`, `e2e/consulting.spec.ts`,
`e2e/data-path.spec.ts`, `e2e/art.spec.ts`. Read-only: `src/components/marketing/IndustryCard.tsx`
(home uses it; propose changes as requests) and `public/photos/`.

1. **`/industrias` hub**: the same six photo cards as the home (reuse `IndustryCard` with the
   photo from `public/photos/<slug>.(webp|jpg)`), filter chips kept, the compare entry kept.
2. **Guide page `/industrias/[slug]`** and sections `[seccion]`: wide layout, a guide hero with
   the industry photo (cropped, with a soft paper fade, not full-bleed stock look), facts row
   (reviewed date, next review, sources) kept, the table of contents as an editorial index list
   (like the home entry list), the **reading progress bar drawn as the route line** with a dot
   that advances, pager cards restyled. MDX reading measure about 68ch. Sources stay visible.
3. Delete the old industry cover art that photos replace if nothing else uses it.

## P3 Tools A: Encaje, CV, Práctica, Diagnóstico (effort high)

Owned: `src/app/(public)/encaje/**`, `src/app/(public)/cv/**`, `src/app/(public)/practica/**`,
`src/app/(public)/diagnostico/**`, `src/components/match/`, `src/components/cv-review/`,
`src/components/practice/`, `src/components/quiz/`, and the specs named after those routes
(`e2e/encaje*.spec.ts`, `e2e/cv*.spec.ts`, `e2e/practica*.spec.ts`, `e2e/diagnostico*.spec.ts`).

- Wide layout with the new PageHeader (eyebrow "Herramientas"), steps as an editorial numbered
  sequence (large Newsreader numerals, hairlines) instead of stacked heavy cards; results with
  real hierarchy (the one thing to do next first). Keep the privacy promise visible ("tu CV no
  sale de tu navegador") but quiet. BYOK flows unchanged in behaviour. WASM loading unchanged.

## P4 Tools B: Candidaturas, Ofertas, Semana, Calendario, Alertas (effort high)

Owned: `src/app/(public)/candidaturas/**`, `ofertas/**`, `semana/**`, `calendario/**`,
`alertas/**`, `src/components/tracker/`, `src/components/postings/`, `src/components/week/`,
`src/components/calendar/`, `src/components/alerts/`, `e2e/candidaturas*.spec.ts`, `e2e/ofertas.spec.ts`, `e2e/semana.spec.ts`,
`e2e/calendario.spec.ts`, `e2e/alertas.spec.ts`.

- Wide layout, new PageHeader, dense but calm data views (Linear-like density: hairline rows,
  tabular numbers, quiet chips), empty states with the route-line art, filters in one bar. Keep
  every localStorage key and behaviour (`path.applications.v1`, `path.saved.v1`,
  `path.ofertas.density.v1`...). `/calendario` dates stay null where unknown.

## P5 Content pages: Preparación, Recursos, Empezar, Contribuir, Legal, Cuenta (effort medium)

Owned: `src/app/(public)/preparacion/**`, `recursos/**`, `empezar/**`, `contribuir/**`,
`legal/**`, `src/app/(account)/**` (visual only, no auth logic), `src/components/library/`,
`src/components/onboarding/`, `src/components/account/` (visual only), `e2e/preparacion-library.spec.ts`,
`e2e/recursos-library.spec.ts`, `e2e/library.spec.ts`, `e2e/empezar.spec.ts`, `e2e/contribuir.spec.ts`,
`e2e/legal.spec.ts`, `e2e/account.spec.ts`.

- Wide layout, new PageHeader, the preparation library as an editorial index (filters kept),
  article pages at reading measure with sources visible, `/empezar` as a clear first-step page,
  legal pages plain and readable. Auth and Supabase calls unchanged.
