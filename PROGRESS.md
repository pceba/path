# PROGRESS

Last updated: 2026-12-01 (Claude Opus 5.5, orchestrator 4)

## Current step

**Nav/UX Phase 0 done and shipped** (`main` = `f8c0529`): A1 `docs/ux/inventory.md` +
`docs/ux/link-graph.md`, A2 `docs/ux/audit.md` (+126 screenshots in `docs/screenshots/ux-audit/`),
C1 made `supabase-rls` green (signed-in axe asserts the `/cuenta/encaje` redirect, `--workers=1`).
**All four CI jobs green for the first time** (run 46578583762), Vercel success, live smoke 35/35.
Briefs: `docs/briefs/nav_phase0.md`; handovers `docs/handover/nav0_{a1,a2,c1}.md`.

**A2 F1 fixed and live** (`main` = `7f76797`, CI run 46582283029 green, smoke 35/35): the CSP
blocked WASM after in-app navigation to `/encaje` or `/cv`; now `'wasm-unsafe-eval'` is on every
page (one CSP, `next.config.mjs`), with click-through specs in `e2e/security.spec.ts`. Checked
on production: home → «Mi encaje» by click compiles WebAssembly. PR #3 closed (landed via main).

## Next task

**Phase 1 reframed by Pablo (2026-12-01):** before choosing a nav model, map the **whole future
product** as a skeleton (empty sections are fine, not in production, no "Pronto" labels). His
pillars: industry hubs (shared + industry tools), offers/events/applications, a community and
networking zone (Q&A, associations, practice-partner matching with profile and calendar,
university clubs), a preparation zone (CV, cover letters, fit and technical interviews; shared vs
per-industry). Pablo is running `docs/design/neon-product-map-prompt.md` in Neon and will bring
back its stage 3 output; then draw sitemap, desktop nav model, journeys and naming table from it
and record choices in `docs/design/nav-ux-decisions.md`. "Empezar" decided after that. **Mobile
parked** until desktop is polished (keep the 375 px no-scroll guard). First IA options board
(route / content+tools / "Mi ruta") was shown and not chosen.

## Open threads

- Hero: the cascade word reserves two lines; option "IA" in the hero only (ask Pablo).
- Leftovers: `EmptyArt` still used by cv-review, library, match, practice; promote `tool-steps`;
  `Segmented` 1 px overflow at 343 px; `/cuenta/encaje` folder is dead (redirect);
  `docs/ownership.md` stale; LHCI perf `warn`; `big-law/proceso.mdx:5`; `/preparacion/cv-y-carta`.
- Branch protection on `main`: Pablo said not for now.

## Pablo's queue

Resend Verified → `ALERTS_LIVE=true` + R2 Part B; Supabase email templates; Vercel `www` → apex
308; firm logos, `/contribuir` inbox; Adzuna secrets for F8; define what "Empezar" does; delete
`.claude/worktrees/` folders.

## Gotchas

- Before pushing: `npm run verify`; after pushing: watch CI and Vercel, then live smoke. Vercel
  deploys even when CI is red. `supabase-rls` only runs in CI (no Docker here).
- Parallel sessions running Playwright hold 3000/3100/3250: never run the suite while they do.
- `typecheck` runs `next typegen` first (image types on a clean checkout).
- WASM stamp covers only `config/{rules,lexicon,companies}.yaml` + crates; rebuild with
  `sh crates/cw-wasm/build.sh`. Windows Rust: `cargo +stable-x86_64-pc-windows-gnu`.
- Live smoke catches what local suites miss (console errors from SVGs on production data).
- Flakes under load: `preparacion-library` search, `home-tour`, hero rotation, mobile Buscar,
  `shell` phone palette.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
