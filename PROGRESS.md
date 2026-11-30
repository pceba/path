# PROGRESS

Last updated: 2026-11-30 night (Claude Opus 5.5, orchestrator 2, handing over)

## Current step

**v7 home is live** (`2508c08`, live smoke 35/35): hero, logo wall, route, industries with
photos, tools tabs. Pablo reviewed it and asked for a v8 round: **read `docs/design/v8-plan.md`
first**, it is the full brief for the next orchestrator (decisions, phases, owners, checks).

## Next task

v8 **Phase A**: show Pablo options (rotating word, four entry blocks, logo), confirm the AI
industry title, ask for the photo source links. Then Phase B sessions (light only + header
buttons + AI rename; home sections) on his go-ahead.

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
