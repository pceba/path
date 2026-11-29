# PROGRESS

Last updated: 2026-11-30 (Claude Opus 5.5, orchestrator 2)

## Current step

Waves 4, 5, 5b and **wave 6 first half (F1-F4 + P1)** are merged on main (`684e282`) and deployed
to **https://pathcareers.app** (noindex). Local chain: cargo fmt/clippy/test green, 398 unit tests,
budget max 184.9 kB, Playwright 769 passed (2 timing flakes, both green alone; voice one fixed);
live smoke **35/35**. Next: **wave 6 second half (F5-F9)**, brief in `docs/briefs/w6_f5_f9.md`.

- Earlier waves: audits in `docs/audit/`, handovers `docs/handover/i*.md`, ui review `ui-v6.md`.
- **F1** `/semana`: `buildWeek` (pure, ≤ 5 ranked actions), ticks in `path.week.v1`, "Lo
  siguiente" card on home (returning visitors only) and `/cuenta`.
- **F2** `/encaje`: skill gaps from `config/skills.yaml` (frozen into `src/lib/match/skills-data.ts`;
  regenerate with `UPDATE_SKILLS=1`), plain-Spanish reasons, 3 profile versions
  (`path.encaje.profiles.v1`), styled CV picker. AI/data/PE skill lists are "provisional".
- **F3** `/cv`: WASM `cv_sections`, BYOK review with exact preview + redaction, `path.cvreview.v1`;
  `/cv` CSP allows `wasm-unsafe-eval`. WASM bundle 842 kB gz (lazy).
- **F4** `/practica`: market sizing / profitability / M&A, history `path.practice.history.v1`,
  timer, voice (click to start, never auto-sent), one `Segmented` pattern.
- **P1**: Icon swaps, PageHeader mapping (`ui/README.md`), dismissible announcement
  (`path.announcement.v1`), `/calendario` grouped by industry, lazy CommandPalette, light OG,
  alerts on `workflow_run` after scheduled postings, RFC 8058 `POST /alertas/baja/unsubscribe`.
- Orchestrator: `/cv` in nav/palette/footer, bundle-budget snapshot fix, `/legal/cookies` lists
  local tool data (cookies version 2026-11-30).

## Next task

Launch F5-F9 from `docs/briefs/w6_f5_f9.md` (max 5 at once; start sessions only on Pablo's
words). At merge: wire their nav entries in `site-data.ts`, cookies lines, F9 layout mount, push
migrations (F7/F8) with `db push --remote --yes` after review.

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
