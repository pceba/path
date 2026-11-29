# PROGRESS

Last updated: 2026-11-29 night (Claude Opus 5.5, orchestrator 2)

## Current step

Waves 4, 5 and **5b I0-I6** are merged on main (`9945aa9`) and deployed to
**https://pathcareers.app** (noindex). Local chain 653 passed / 0 failed; live smoke **35/35**.
Next: I7 (needs Pablo's OK to delete), then **wave 6 first half (F1-F4)** in `docs/plan-next.md`.

- Waves 4-5 summary: audits in `docs/audit/`, primitives `/dev/ui`, tokens 2.0, art `/dev/art`,
  motion, home demos + tour, mobile bottom bar/sheets, polish, bundle budget + Lighthouse CI.
- **I0**: `/encaje` failed in prod (PostgREST select lacked `external_id`, required by the Rust
  `Posting`). Contract test in `postings.test.ts`; CI data path: `e2e/mock-postgrest.mjs` +
  `e2e/fixtures/postings.json` → second `next start` on 3250 (`E2E_POSTGREST_URL`, server-only,
  ignored on Vercel) → `e2e/data-path.spec.ts`. `/encaje` calls `connection()`.
- **I1 perf**: `/candidaturas` CLS 0.26 → ~0 (skeleton in HTML), hero paints at once,
  `content-visibility` on tour/TryFit. Mobile perf 90-97; LHCI perf stays `warn` (7 routes 90-94:
  blocking CSS, React floor). `inlineCss` and `browserslist` rejected with numbers.
- **I2 shell**: viewportFit cover, light/dark themeColor, appleWebApp; toast above bottom bar and
  sticky actions (`--bottom-inset`, `--sticky-h`); `StickyActions` on `/candidaturas` and
  `/practica`; SourcesDisclosure on shared Sheet; z-index table in `docs/handover/i2-shell.md`.
- **I3 a11y**: axe on open states, flows (tour, TryFit, kanban focus), reduced motion; signed-in
  spec gated on `SUPABASE_E2E=1` (no Docker locally; CI step added, not yet seen green).
- **I4 visual**: `e2e/visual.spec.ts` (`VISUAL=1`, win32 baselines), `docs/screenshots/v6/`,
  review `docs/audit/ui-v6.md`.
- **I5 security**: `/alertas/baja` GET confirm + POST action; `src/proxy.ts`; CSP stays static
  (ADR-006); `alerts.yml` sends only if repo variable `ALERTS_LIVE=true`.
- **I6 copy** (done here): `/cuenta` delete scope, `/ofertas` "una vez al día", actionable errors;
  `docs/audit/copy-v6.md` (one `content/` line to rephrase: `big-law/proceso.mdx:5`).

## Next task

Ask Pablo for I7 deletions; then write `docs/briefs/w6_f1_f4.md` and launch F1-F4 (max 5
sessions at once; this session can only start sessions on Pablo's own words). Gemini reports
(`docs/research/sources/gemini-<industry>-*.pdf`): one session per report, verified digest.

## Open threads

- I1 requests: lazy-load `CommandPalette` on first open (18 kB gzip); LHCI `NO_NAVSTART` with COOP.
- I5: RFC 8058 one-click unsubscribe needs `/alertas/baja/unsubscribe/route.ts` (later).
- Alerts cron (06:17 UTC) can run before the late postings run: trigger via `workflow_run` (I7).
- I4 findings in `docs/audit/ui-v6.md` feed wave 6 polish.

## Pablo's queue

Resend Verified → set repo variable `ALERTS_LIVE=true` + R2 Part B (`docs/audit/live.md`); paste
Spanish templates in Supabase; Vercel `www` → apex 308; decisions: firm logos, `/contribuir`
inbox, I7 deletions.

## Gotchas

- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu` with WinLibs `mingw64/bin` on PATH.
- `cargo test` regenerates `src/lib/generated/`; commit it. Rebuild WASM: `sh crates/cw-wasm/build.sh`.
- Sessions: own `next start -p 41x0` + `BASE_URL`; killing processes is blocked. Port 3200 is held
  by a stale U4 server. Fresh worktrees need `npm ci`; new log file per background run.
- `format:check` covers `docs/` incl. JSON; Python edits on Windows: `newline=''` (CRLF).
- `e2e/preparacion-library.spec.ts` search can flake under full-suite load (passes alone).
- Supabase: `npx supabase db query --remote --read-only`; migrations `db push --remote --yes`.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
- ~27 worktrees in `.claude/worktrees/` + merged `claude/*` branches: ask before removing (I7).
