# PROGRESS

Last updated: 2026-11-30 evening (Claude Opus 5.5, orchestrator 2)

## Current step

**v7 foundation is live** (`6204fd8`, pathcareers.app, live smoke 35/35; chain 771/771 Playwright,
418 unit, budget max 185 kB). Pablo paused F5-F9 to redefine the UI first: plan
`docs/design/home-v7-plan.md`, he chose palette **C Piedra y salvia** and **Newsreader + Source
Sans 3**. Next: **Phase 2, home rebuild** with sessions H1 (hero, background, route) and H2
(logos, industries with photos, tools), brief `docs/briefs/v7_home.md`; then Phase 3 page by
page; then navigation and sections.

- V1 (`docs/handover/v1-foundation.md`): palette C both themes, fonts (Geist removed, mono only
  for code), `<Page wide>` 90rem on 8 tool routes, `punctuation.test.ts` (no em dash, no `·`),
  title `%s | Path`, textures. Orchestrator fixes: tracker focus after delete; Toast returns to
  the bottom only after the press ends (it swallowed clicks; was the "flaky" voice test).
- Wave 6 first half (F1-F4 + P1) is live: `/semana`, Encaje 2.0, `/cv`, Practice 2.0, polish.
  F5-F9 brief parked in `docs/briefs/w6_f5_f9.md`.

## Next task

Launch H1 and H2 from `docs/briefs/v7_home.md` (on Pablo's words). At merge: rebuild
`src/app/(public)/page.tsx` in the new order, remove the stats strip, TryFit, tour and trust
row from the home, ask Pablo before deleting their files.

## Open threads

- Small leftovers: `week` icon (reuses calendar), `/semana` and `/cv` not in `a11y.spec.ts`
  ROUTES (own specs run axe), visual baselines not regenerated after P1, `docs/ownership.md` and
  stale `src/middleware.ts` mentions, home demo still says "coincide:", `cw-match` structured
  reasons, `/preparacion/cv-y-carta` has no content.
- LHCI perf stays `warn`; I3 signed-in spec not yet seen green in CI; `big-law/proceso.mdx:5`.
- Signed-in paths of `/semana` and `/cuenta` card untested locally (no Docker).

## Pablo's queue

Resend Verified → repo variable `ALERTS_LIVE=true` + R2 Part B; paste Supabase email templates;
Vercel `www` → apex 308; decisions: firm logos, `/contribuir` inbox; for F8: Adzuna app id/key as
repo secrets `ADZUNA_APP_ID`/`ADZUNA_APP_KEY`; delete `.claude/worktrees/` folders (Settings ›
Storage or by hand; auto mode blocks it).

## Gotchas

- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu` with WinLibs `mingw64/bin` on PATH.
- `cargo test` regenerates `src/lib/generated/`; commit it. Rebuild WASM: `sh crates/cw-wasm/build.sh`.
- Sessions: own `next start` port + `BASE_URL`; stale servers hold 3200, 4200, 4400, 4500, 4510.
- `format:check` covers `docs/`; Python edits on Windows: `newline=''`.
- Full-suite flakes under load: `preparacion-library` search, `home-tour` auto-advance.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
