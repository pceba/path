# PROGRESS

Last updated: 2026-12-04 (Antigravity Orchestrator, Overnight Marathon — Batch 3 ready for PR #14)

## Current step

- **Merged to `main` (`290932d`, PR #4 + PR #13, CI green, live on https://pathcareers.app):**
  - Restored 4-row scrolling SVG `LogoWall` with non-affiliation disclaimer (D13=`(c)` per Pablo).
  - Phase A complete (briefs 01-07), 30+ pinned Action SHAs, scanners, `age` backups/restore drill,
    legal suite, zero-tracking `metrics_daily` + `/c/<slug>`, 5x weekday alerts, `/consejo-editorial`,
    JSON-LD, `/empresas` + flagged sponsorships, Case-Math Gym, Clubs Toolkit + `.ics`, gated `/semanal`.
  - **Consultoría v2 (E08):** all 10 chapters rewritten from **123 verbatim-verified claims** (28
    official sources incl. AEC 2025, Bain, BOE XIX Convenio + 2026-2027 statutory salary tables).
  - **E11 («Entrevistas de caso»)**, **E18 (Weekly Data Round)**, **E16 (`/calendario` watchlist)**.
- **Branch `feat/batch3-prep-guides-cv-and-gdpr` (PR #14):**
  - **E22 («CV y carta»):** upgraded `/preparacion/cv` with before/after rewrites, sector rules,
    ES vs London guide, and interactive copyable/downloadable ES/EN CV & cover-letter templates.
  - **Prep guides:** published «Fit y comportamiento» and «Networking» (4/7 prep guides now full MDX).
  - **E26 (GDPR 24m inactive-account cleanup):** SQL migration + pgTAP suite + dry-run-default script
    - pinned monthly workflow + runbook.

## Next task

1. Merge PR #14 after CI (incl. Docker `supabase-rls` pgTAP) turns 100% green.
2. **Batch 4 (PR #15):** Banca de Inversión v2 & Big Law v2 verified claims ledgers (60 cached pages
   ready) + chapter upgrades + remaining 3 prep guides (Assessment centres, Modelización, Técnicas).
3. **Batch 5 (PR #16):** Inteligencia Artificial & Data Science v2 + Exhibit Drill + Dependabot triage.

## Open threads

- Pablo's human-only launch queue: `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL`; backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, `restore-drill` env) + private repo flip; lawyer
  review of 13 `[pendiente de revisión legal]` items; friends' agreements; 3 named consulting
  reviewers; trademark search (D6); Resend Verified -> `ALERTS_LIVE=true`.
- 5:00 AM daemon continuation schedule armed in case token quota exhausts overnight.

## Gotchas

- Before pushing: `npm run verify`; after: check `gh run list --limit 3` (Docker `supabase-rls`).
- `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict` gates public launch until identity
  env vars and named consulting reviewers replace `reviewer: "founder"`.
- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu`.
