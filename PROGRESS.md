# PROGRESS

Last updated: 2026-12-04 (Antigravity Orchestrator, Batch 4 ready for PR #15)

## Current step

- **Merged to `main` (`520be73`, PR #4 + PR #13 + PR #14, all CI incl. Docker pgTAP green):**
  - Restored 4-row scrolling SVG `LogoWall` (D13=`(c)`), live on https://pathcareers.app.
  - Phase A complete (briefs 01-07), scanners, backups/restore drill, legal suite, zero-tracking
    counters + `/c/<slug>`, 5x weekday alerts, `/consejo-editorial`, JSON-LD, `/empresas`, Case-Math
    Gym, Clubs Toolkit + `.ics`, gated `/semanal`, E18 Weekly Data Round, E16 `/calendario` watchlist.
  - **E22 («CV y carta»)** with ES/EN templates, **E26 (GDPR 24m inactive-account cleanup)** + pgTAP.
  - **Consultoría v2 (E08):** 10/10 chapters rewritten from **123 verbatim-verified claims**.
- **Branch `feat/batch4-ib-biglaw-and-all-prep-guides` (PR #15):**
  - **All 7/7 cross-industry prep guides complete (0 outlines left in `/preparacion`):** added
    `assessment-centres`, `pruebas-de-modelizacion`, and `entrevistas-tecnicas`.
  - **E23 (Banca de Inversión v2):** 40 verbatim-verified claims (`claims.yaml`), 10/10 chapters
    complete (0 outlines left) + guided EV/EBITDA valuation exercise.
  - **E24 (Big Law v2):** 45 verbatim-verified claims (`claims.yaml`), 10/10 chapters complete
    (0 outlines left) + guided M&A legal due-diligence exercise. (IB & Big Law remain `noindex`
    until named professional reviewers sign off.)

## Next task

1. Run Batch 4 Playwright + axe, open PR #15, verify CI green, and squash-merge into `main`.
2. **Batch 5 (PR #16):** E31 Inteligencia Artificial & Data Science v2 (Pablo's own field!) +
   interactive Exhibit Drill / timed sprint on `/preparacion/ejercicios` + safe Dependabot triage.

## Open threads

- Pablo's human-only launch queue: `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL`; backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, `restore-drill` env) + private repo flip; lawyer
  review of 13 `[pendiente de revisión legal]` items; friends' agreements; named professional
  reviewers (Consultoría first, then IB & Big Law); trademark search (D6); Resend `ALERTS_LIVE=true`.

## Gotchas

- Before pushing: `npm run verify`; after: check `gh run list --limit 3` (Docker `supabase-rls`).
- `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict` gates public launch until identity
  env vars and named consulting reviewers replace `reviewer: "founder"`.
- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu`.
