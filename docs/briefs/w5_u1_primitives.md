# Brief U1: primitives consolidation (wave 5, runs alone)

Master plan: `docs/plan-next.md` (wave 5, U1). Inputs: `docs/audit/ui.md` (R1, section
"Cross-cutting" lists every local copy with `file:line`), `docs/audit/a11y.md` (R5),
`src/components/ui/README.md`. Read `AGENTS.md` and `PROGRESS.md` (gotchas) first.

Common rules: branch from the local `main` (`ws5/u1-primitives`), no push. No new dependencies.
UI copy in Spanish (tú); code, comments and docs in English. Tokens only (`src/styles/tokens.css`);
you may **add** tokens U1 needs (e.g. `--text-h1-hero|page|tool`), never rename or remove one
(U2 owns the token overhaul next). 375 px, keyboard, AA, motion off under reduced motion. Keep
every `e2e/a11y.spec.ts` axe check green. Commit after each step. All checks green before your
final commit: `npm run typecheck && npm run lint && npm run format:check && npm test && npm run build && npx playwright test`
(kill orphan `next start`/`next dev` on :3000/:3100 first or use your own `BASE_URL` port).
Handover `docs/handover/u1-primitives.md` ≤25 lines. Final message: branch, commits, pages
migrated, pages not migrated, files touched outside the list below.

Owned: `src/components/ui/**`, `src/app/(public)/dev/ui/` (gallery), and, **only to replace a
local copy with a primitive** (delete the local CSS it no longer needs), every page and
component CSS module listed in the R1 cross-cutting section. Do not change copy, data, routes or
behaviour. Do not touch `content/`, `crates/`, `src/lib/**` (except importing),
`next.config.mjs`, `src/components/ui/site-data.ts`.

## Step 1: primitives (in `src/components/ui/`, exported from `index.ts`, unit-tested)

- `PageHeader`: eyebrow (Geist Mono), title, lead, actions; `size` = `hero | page | tool`
  (hero 96, page 68, tool 46 at 1280, fluid down to 375); one top-padding rule for all pages.
  Hero: `/` and `/industrias` only. Page: guides, library, `/ofertas`, account, legal. Tool:
  `/empezar`, `/diagnostico`, `/encaje`, `/candidaturas`, `/calendario`, `/practica`,
  `/contribuir`, `/alertas/baja`, 404 (fixes R1 P1-2: `/practica` drops from hero to tool).
- `Chip` (toggle, `aria-pressed`, optional count) and `FilterBar` (chip groups + search +
  sort slot; state synced to the URL search params with `useSearchParams`/`router.replace`, no
  scroll jump; collapses behind a "Filtros" disclosure at 375 px).
- `Tag` variants merged (status, level, kind, "nueva"): extend the existing `Tag`, don't add a
  second one.
- `Card` variants: `link`, `stat`, `tool`, `posting`, `resource` (extend existing `Card`).
- `EmptyState` (icon slot, title, text, action), `Skeleton` (block, text lines; shimmer off
  under reduced motion), `StatBar`, `Progress` (bar + ring), `Segmented`, `Kbd`, `Tooltip`
  (hover + focus, Escape closes, `aria-describedby`), `Sheet` (bottom sheet at 375 px built on
  the existing `Dialog` focus handling; desktop falls back to `Dialog`).
- Native control styles in `form.module.css`: `input[type=file]`, and `min-width: 0` on panel
  grid children (fixes R1 P1-1, `/encaje` overflow at 375 px; assert `scrollWidth <= 375` in an
  e2e check inside `e2e/ui-primitives.spec.ts`, new, owned).

## Step 2: gallery

`/dev/ui` (dev only, already exists) shows every primitive and variant, light and dark, with a
375 px preview frame. Spec: `e2e/ui-primitives.spec.ts` against the dev server (see
`playwright.config.ts` DEV_URL pattern).

## Step 3: migrate pages (in this order; commit per group)

1. Page headers on every route (all three sizes).
2. Filter chips + filter bars: `/ofertas`, `/recursos`, `/preparacion`, `/candidaturas`,
   `/calendario`, home industry filter.
3. Empty states and skeletons (`/ofertas`, `/candidaturas`, `/recursos` saved, `/calendario`).
4. Tags/badges and cards (the 12 local card styles in R1).

If time runs out, stop at a group boundary with everything green and list what remains in the
handover; a follow-up session will finish it. Update `src/components/ui/README.md` with each
primitive (one line each: purpose, props, when not to use it).
