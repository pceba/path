# PROGRESS

Last updated: 2026-11-30 night (Claude Opus 5.5, orchestrator 3)

## Current step

**v8 round** (brief: `docs/design/v8-plan.md`, choices in its "Phase A choices" section).
Phase A done (word: letter cascade, big, upright, teal; entry blocks: index list; AI title
"Inteligencia artificial"; logo: compass rose, stone arms, teal north, `docs/design/v8-logo-compass.svg`).
Phase B merged on local `main` (B1 light only + header buttons + AI rename + no hero pause;
B2 logo wall 4 rows, route title, six equal industry cards with photos, background lines).
Full chain green on `af65283` (389 unit, 665 Playwright; hero rotation spec flaky under load,
passes alone). **Not pushed, not deployed.**

Phase C running: C1 hero (`docs/briefs/v8_phase_c.md`, session `v8-c1-hero`), C2 logo
(`v8-c2-logo`), each in its own worktree branch.

## Next task

Merge C1 then C2 (`git merge --no-ff`), full chain, regenerate visual baselines
(`VISUAL=1 npx playwright test e2e/visual.spec.ts --update-snapshots`), then Phase D: deploy
only after Pablo gives the five photo source links (fill `PENDING` rows in `docs/credits.md`),
live smoke 35/35, screenshots in `docs/screenshots/v8-home/` (delete `v7-home/`), home README.

## Open threads

- Photo source links (G1) from Pablo: blocks deploy.
- Small leftovers: `week` icon, `/semana` and `/cv` not in `a11y.spec.ts` ROUTES, `docs/ownership.md`
  and `src/middleware.ts` mentions, home demo "coincide:", `cw-match` reasons, `/preparacion/cv-y-carta`
  empty, LHCI perf `warn`, I3 signed-in spec not seen green in CI, `big-law/proceso.mdx:5`.
- `docs/decisions.md` still mentions the removed theme script in older entries (historical, fine).

## Pablo's queue

Photo links (above); Resend Verified → `ALERTS_LIVE=true` + R2 Part B; Supabase email templates;
Vercel `www` → apex 308; firm logos, `/contribuir` inbox; Adzuna secrets for F8; delete
`.claude/worktrees/` folders.

## Gotchas

- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu` with WinLibs `mingw64/bin` on PATH.
- `cargo test` regenerates `src/lib/generated/`; commit it. Rebuild WASM: `sh crates/cw-wasm/build.sh`.
- Sessions: own `next start` port + `BASE_URL`; stale servers may hold 3200, 4200, 4400-4950.
- `format:check` covers `docs/`; run prettier on every session's last commit after merging.
- Full-suite flakes under load: `preparacion-library` search, `home-tour`, hero rotation, mobile Buscar.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
