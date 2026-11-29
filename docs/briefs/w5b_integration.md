# Briefs I1-I6 (wave 5b: integration, fixes, quality bar; six parallel sessions)

Master plan: `docs/plan-next.md` (wave 5b). Read `AGENTS.md`, `PROGRESS.md` and your inputs
below first. I0 is done on main (`/encaje` failed in production because `external_id` was not
selected; CI now has a fixture data path: `e2e/mock-postgrest.mjs` + `e2e/fixtures/postings.json` feed
a second `next start` on 3250, spec `e2e/data-path.spec.ts`). I7 waits for Pablo.

Common rules: branch from the local `main`, no push. Fresh worktree: `npm ci` first. **No new
dependencies.** UI copy in Spanish (tú, direct, no hype); code, comments, docs in English.
Identity fixed (Geist / Geist Mono, `#ECEEF1`, `#171C24`, cobalt `#3550B0`). Tokens only
(`docs/design/tokens.md`); compose U1 primitives (`src/components/ui/README.md`), never restyle
them locally. 375 px, keyboard, AA in both themes, everything off under `prefers-reduced-motion`.
Keep `e2e/a11y.spec.ts`, `e2e/security.spec.ts`, `e2e/art.spec.ts`, `e2e/mobile.spec.ts` and
`e2e/data-path.spec.ts` green; update a spec only when your item changes the behaviour it checks,
never weaken one. Touch **only** your owned files; anything else is a request in your handover.
Commit after each step.

Checks before the final commit: `npm run typecheck && npm run lint && npm run format:check &&
npm test && npm run build && node scripts/bundle-budget.mjs && npx playwright test`. Six sessions
run at once: start your own `npx next start -p <port>` and set `BASE_URL=http://localhost:<port>`
for Playwright (I1 4100, I2 4200, I3 4300, I4 4400, I5 4500, I6 4600). With `BASE_URL` set the
dev-only and data-path specs skip; the orchestrator runs them at merge. Never kill other
sessions' servers. `npx prettier --write` every new file (`format:check` covers `docs/`). Next 16
has breaking changes: read the guide in `node_modules/next/dist/docs/` before using an API.
Handover `docs/handover/<id>.md` ≤ 20 lines. Final message: branch, commits, files touched
outside owned, numbers before/after, what is undone. ~60 minutes.

## I1 Performance to ≥ 95 (effort high)

Input: `docs/audit/perf.md` (U8: mobile perf 71-90, `/candidaturas` CLS 0.28, TBT 780 ms, home
LCP 3.5 s), `docs/handover/u8-perf.md`. Owned: `src/components/tracker/`, `src/app/(public)/candidaturas/`
**except** `page.tsx` (I2 wires StickyActions there; ask in the handover if you need it),
`src/app/(public)/page.tsx` + `home.module.css` and `src/components/marketing/` (perf changes
only, no copy), `next.config.mjs` (**`experimental` keys only**; I5 owns `headers`),
`package.json` (`browserslist` field only), `lighthouserc.json`, `.github/workflows/lighthouse.yml`,
`docs/audit/perf.md`, `e2e/perf.spec.ts`.

- `/candidaturas`: reserve the board's height on the server (skeleton with the same box as the
  hydrated board) so CLS ≤ 0.1; cut TBT (defer non-visible columns, avoid hydrating hidden
  dialogs).
- Home LCP: find the LCP element and make it render from HTML (no client-only hero, no font
  swap shift); keep U5's demos but lazy-hydrate below the fold.
- Try `experimental.inlineCss` (read the Next 16 docs; keep only if it measurably helps) and a
  modern `browserslist` (drop legacy polyfills, ~13 kB).
- Measure 10 key routes before/after (LHCI mobile, 3 runs median). When every route is ≥ 95,
  turn LHCI performance from `warn` to `error`; if one is not, leave `warn` and say which and why.

## I2 Shell integration (effort high)

Input: `docs/handover/{u3-motion,u6-mobile,u7-polish}.md`. Owned: `src/app/layout.tsx`,
`src/app/manifest.ts`, `src/components/ui/{Toast,Sheet,Dialog,SourcesDisclosure,Shell,BottomBar}.tsx`
and their CSS modules, `src/components/nav/`, `src/styles/tokens.css` (**only** `--z-*` and a
new `--bottom-inset` if missing), `src/styles/globals.css` (safe-area rules only),
`src/app/(public)/candidaturas/page.tsx`, `src/app/(public)/practica/page.tsx` (shells only),
`e2e/shell.spec.ts` (new).

- Root layout: `viewport` with `viewportFit: "cover"`, light/dark `themeColor`
  (`#ECEEF1` / the dark surface token value), `appleWebApp` metadata (title `path`, status bar).
- Toast sits above the bottom bar (`--bottom-inset` = bar height + safe area) and above sticky
  actions; never covers a focused input.
- Wire `StickyActions` on `/candidaturas` (primary: add an application) and `/practica`
  (primary: send) at < 768 px; desktop unchanged.
- `SourcesDisclosure` uses the shared `Sheet` on phones (one implementation, same API).
- Audit and document the z-index stack (bar, sticky actions, toast, palette, sheet, dialog,
  skip link) as `--z-*` tokens; one table in your handover.
- `shell.spec.ts`: at 375 px the toast does not overlap the bottom bar; sticky action is
  reachable and not covered; palette and sheet stack above the bar; themeColor has both media.

## I3 Accessibility, deeper (effort high)

Input: `docs/audit/a11y.md` (R5), `docs/handover/r5-a11y.md`. Owned: `e2e/a11y*.spec.ts`
(new files welcome, e.g. `a11y-open-states.spec.ts`, `a11y-signed-in.spec.ts`), **attribute-only
fixes** (`aria-*`, `role`, labels, `alt`, focus order, `tabIndex`, `inert`) in any component
**except** I2's owned files (list those fixes as requests), `.github/workflows/ci.yml` (one new
step or job, see below), `docs/audit/a11y.md` (append a "Wave 5b" section).

- axe (`@axe-core/playwright`, already a dependency) on open states: mobile menu, command
  palette, every Dialog/Sheet (desktop and as sheet at 375 px), sources drawer, filter sheet,
  bottom bar Herramientas sheet, toast. Zero serious/critical violations.
- Signed-in pages (`/cuenta`, `/cuenta/alertas`, `/cuenta/exportar`, synced `/candidaturas`):
  use the local Supabase stack (`npx supabase start`, seeded fictional users in
  `supabase/seed.sql`, never real data). If Docker is not available locally, write the spec
  gated on `SUPABASE_E2E=1` and add it to CI as a step in the existing `supabase-rls` job (local
  stack keys only, no project secrets); say clearly what you could not run.
- Screen-reader pass (reasoned from the accessibility tree, NVDA if available) of the home tour,
  "Prueba Encaje aquí" and the kanban (moves announced, focus kept after a move).
- Reduced motion: under `prefers-reduced-motion: reduce` no animation over 0.01 s on the home,
  tour, count-ups, view transitions, sheets.

## I4 Visual regression + review pass

Owned: `e2e/visual.spec.ts` (new) + its snapshot folder, `playwright.config.ts` (**only**
`expect.toHaveScreenshot` defaults / `snapshotPathTemplate`; keep the webServer entries as they
are), `docs/screenshots/v6/`, `docs/audit/ui-v6.md` (new), `e2e/capture-v6.mjs` (new, optional).

- `visual.spec.ts`: ~12 key routes (home, `/industrias`, one guide, `/preparacion`, `/recursos`,
  `/empezar`, `/diagnostico`, `/encaje`, `/candidaturas`, `/calendario`, `/practica`, `/ofertas`)
  × 375 / 1280 × light / dark with `toHaveScreenshot`, committed baselines. Use the fixture
  server (`http://localhost:3250`, fictional postings) for `/ofertas` and `/encaje`. Mask
  anything time-dependent (relative dates, counters mid-animation); reduced motion on. Font
  rendering differs between Windows and Linux: include `{platform}` in the snapshot path and
  run the spec only when `VISUAL=1` is set, so CI does not compare Windows baselines on Linux.
- Fresh screenshots in `docs/screenshots/v6/` (same routes, both widths, both themes).
- Review pass with a cheaper subagent (Haiku) over those screenshots: `docs/audit/ui-v6.md`
  with severity-ranked findings (P1/P2/P3), each with route, what is wrong, the fix and the
  owning folder. Compare against `docs/audit/ui.md` (R1): what got fixed, what regressed.

## I5 Security leftovers (effort high)

Input: `docs/audit/security.md` (R6), `docs/handover/r6-security.md`. Owned:
`src/app/(public)/alertas/`, `src/middleware.ts` → `src/proxy.ts`, `next.config.mjs`
(**`headers` / CSP only**; I1 owns `experimental`), `.github/workflows/alerts.yml`,
`docs/decisions.md` (one new entry), `e2e/alertas.spec.ts`, `e2e/security.spec.ts`.

- `/alertas/baja`: GET shows a confirm page (no side effect, `Referrer-Policy: no-referrer`
  kept); POST (form, same origin) unsubscribes, then a done state. Token never logged.
- Rename `src/middleware.ts` → `src/proxy.ts` following the Next 16 docs (the build prints the
  deprecation); the session refresh and redirects keep working (`e2e/account.spec.ts`,
  `e2e/encaje-public.spec.ts` stay green).
- CSP: decide nonce-based vs the current static policy with `'unsafe-inline'` scripts; write the
  decision with trade-offs (static rendering, caching, Vercel Hobby) in `docs/decisions.md`.
  Implement only if the cost is low and every route keeps its rendering mode; else document.
- `alerts.yml`: emails go out only when the repository variable `ALERTS_LIVE` is `true` (set by
  Pablo once Resend shows Verified); otherwise dry-run. Document it at the top of the file.

## I6 Copy and facts (effort medium)

Input: `docs/audit/live.md` (R2, P2 on `/cuenta` delete), `docs/audit/facts.md` (R4),
`docs/audit/ui.md` (R1). Owned: UI copy strings (text nodes, labels, hints, empty states, toasts)
in `src/components/{account,calendar,compare,postings,match,practice,diagnostico,empezar,onboarding}/`
and their page shells under `src/app/`, **except** files owned by I1 (tracker, home, marketing)
and I2 (candidaturas/practica page shells, ui/ shell files): put those as a copy table in your
handover. Never edit `content/` (report instead). `docs/audit/copy-v6.md` (new).

- One microcopy pass across tools and empty states: tú, direct, no hype, one idea per sentence,
  every empty state says what to do next. Use the `ux-copy` skill.
- `/cuenta` delete-account text lists everything deleted: perfil, candidaturas sincronizadas,
  avisos (R2 P2).
- `/ofertas` update cadence wording matches the collector schedule (`.github/workflows/postings.yml`
  cron) exactly (R4).
- Report (do not fix) year-of-degree wording found in `content/` for the content owner, in
  `docs/audit/copy-v6.md` with file:line.
- Update the e2e assertions that pin copy you changed (search `e2e/` for the old strings).
