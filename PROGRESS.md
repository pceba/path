# PROGRESS

Last updated: 2026-12-03 (Antigravity Orchestrator, Phase A + B/C/D milestone verified & pushed)

## Current step

**All 7 Phase A briefs (01-07) + Phase B/C/D commercial, SEO, clubs, newsletter & exercises gym
shipped, security-audited, visually polished and verified** (`docs/ops/digest/2026-W49.md`).

Shipped: agent workspace (`opencode.json`, `scripts/agent/`, `docs/INDEX.md`); CI diet, 30 pinned
Action SHAs, scanners, `age` backups & restore drill; launch scope (`noindex`, editorial `LogoWall`,
AI Act art. 50, D16 Gemini EEA, `?industria=` routing); 6 legal pages + `/legal/accesibilidad` +
`/legal/patrocinio` + `security.txt`; **70 verified Tier 1-2 consulting claims** (`claims.yaml`,
`--strict-count` green); zero-tracking `metrics_daily` + Next 16 `proxy.ts` + `/c/<slug>`; 5x
weekday alert spread (cap 80, ADR-007); `/consejo-editorial`, JSON-LD, overdue review badge,
`ErrorReportLink`, `launch-check.mjs`; `/empresas` + flagged sponsorships; Case-Math Gym at
`/preparacion/ejercicios`; Clubs Toolkit at `/comunidad/asociaciones` + per-industry `.ics`;
gated «Path Semanal» (`/semanal`); compliance & commercial vault (`docs/legal/`, `docs/ops/`,
`docs/commercial/`).

## Next task

1. Confirm GitHub Actions CI (`check`, `supabase-rls`, `rust`, `wasm`) green on the pushed PR/branch.
2. Add `SUPABASE_DB_URL`, `AGE_RECIPIENT`, and `restore-drill` env (`AGE_IDENTITY` + reviewer), test
   `db-backup.yml` manually, then switch repo private (proprietary `LICENSE` draft in handover).
3. Launch **E08 (Consultoría v2)** from the 70-claim ledger + recruit 3 named reviewers.

## Open threads

- Pablo's queue: fill `NEXT_PUBLIC_CONTROLLER_*` & `NEXT_PUBLIC_CONTACT_EMAIL`; lawyer session on
  the 13 `[pendiente de revisión legal]` topics (`docs/handover/legal-texts-for-launch.md`); Resend
  Verified -> `ALERTS_LIVE=true`; Supabase email templates; Vercel `www` -> apex 308; Adzuna
  secrets; trademark search; friends' agreements (`docs/legal/collaborator-agreement-draft.md`).
- Old `.claude/worktrees/` locked folders (delete after reboot); unmerged branches (`fix/csp-wasm-soft-nav`,
  `claude/rs2-ib-pe-ab2aea`, `claude/nav0-c1-rls-*`) still to review.

## Gotchas

- Before pushing: `npm run verify`; after: CI (`supabase-rls` runs in CI only), Vercel, live smoke.
- `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict` blocks launch until real identity env
  vars and named consulting reviewers replace `reviewer: "founder"`.
- WASM stamp covers `config/{rules,lexicon,companies}.yaml` + crates; rebuild `sh crates/cw-wasm/build.sh`.
- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu`. `/calendario` dates are null on purpose.
