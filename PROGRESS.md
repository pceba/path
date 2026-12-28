# PROGRESS

Last updated: 2026-12-28 (Design system consistency, variable Source Sans 3, and unified 1.75 px icon set)

## Current step

Stacked branch `ws-a/design-system-consistency` (branched from PR #43 `feat/active-learning-studio-and-simulators` at `e5fdd45`):

- **Tokens & frame rhythm:** added append-only `--pad-card`, `--pad-card-compact`, `--pad-panel`, `--gap-split`, `--border-w`, `--border-accent-w`, `--focus-ring-w`, `--focus-ring-offset`, and `--icon-xs/sm/md/lg` in `src/styles/tokens.css`; aligned `/comunidad/asociaciones`, `/consejo-editorial`, and `/semanal` to `<Page wide>`; tightened `<Breadcrumbs>` → `<PageHeader>` spacing.
- **Typography:** upgraded `Source Sans 3` to variable weight (`<= 2` preloads verified), unified `.h3` to Newsreader display, moved non-code UI counters/timers/scores to tabular `--font-sans`, bumped live 11 px badges/keycaps to `--text-caption` (12 px), and removed stray uppercase/raw tracking.
- **Zero-dep icons (1.75 px):** expanded `src/components/icons/shapes.ts` with 11 glyphs, bumped `Icon` and `BottomBar` stroke to `1.75 px`, and refactored 17 hand-rolled inline SVGs across UI, nav, postings, calendar, CV, guides, hero, and study badges.
- **Norman/Krug signifiers & polish:** promoted interactive control borders to `--color-border-control` (WCAG 1.4.11), unified 53 focus rings to `--focus-ring-w` (3 px) and accent bars to `--border-accent-w` (3 px), separated static `Tag` (`--radius-sm`) from clickable pill actions (`--radius-full`), unified solid `var(--color-surface)` cards/callouts, brought `Toast.close` to `--tap` (44 px), and removed raw spacing/border literals.
- **Bundle trim:** dropped barrel import from `src/app/error.tsx`, cutting **15.7 kB gzip** off every route (50/50 routes green, max **186.3 kB** on `/preparacion/practica-ia`).

## Verification

- `format:check`, `typecheck`, `lint`, `check-wasm-stamp`, `check-sponsorships`: exit 0.
- `npm test`: all suites passing (including `contrast.test.ts`, `punctuation.test.ts`, `art.test.tsx`, `primitives.test.tsx`).
- `next build`: 161/161 static pages; `bundle-budget`: 50/50 routes <= 200 kB (max 186.3 kB gzip).
- Playwright E2E (15 affected specs): **395 passed, 79 skipped, 0 failed**.

## Next task

1. Wait for CI on stacked PR `ws-a/design-system-consistency` (base `feat/active-learning-studio-and-simulators`), squash-merge PR #43 into `main`, then rebase/merge this PR.
2. Optional cleanup: remove unused `src/components/guide/PagerCards.tsx` and `.pager*`/`.compactNavs` CSS; refresh visual baselines if desired.
3. Optional technical polish: review open Dependabot PRs (`#35` `thiserror`, `#40`, `#41`, `#42`); apply `20261226090000_sponsorships.sql` before enabling sponsorships.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
