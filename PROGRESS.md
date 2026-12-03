# PROGRESS

Last updated: 2026-12-03 (Antigravity Orchestrator, Phase A merged to main; Phase B/C ready for PR #5)

## Current step

- **Merged to `main` (`c4ca99e`, PR #4, 10/10 CI green):** All 7 Phase A briefs (01-07), 30 pinned
  Action SHAs, CI diet, scanners, `age` backups/restore drill, legal suite, zero-tracking counters
  - `/c/<slug>`, 5x weekday alerts, `/consejo-editorial`, JSON-LD, `/empresas` + flagged
    sponsorships, Case-Math Gym (`/preparacion/ejercicios`), Clubs Toolkit (`/comunidad/asociaciones`
  - `.ics`), gated `/semanal`, and compliance/commercial vault.
- **Branch `feat/phase-b-consultoria-v2-and-prep` (PR #5):**
  - Restored the 4-row scrolling SVG `LogoWall` with non-affiliation notice (D13=`(c)` per Pablo).
  - **E05+:** Expanded consulting claims ledger to **123 verbatim-verified claims** (`114` Tier 1,
    `9` Tier 2) across 28 official sources incl. AEC 2025, Bain hiring/case prep, and BOE XIX
    Convenio (2025-2027) + 2026-2027 statutory salary tables.
  - **E08 (Consultoría v2):** Rewrote all 10 chapters (~6,000+ words, 0 outlines left, 100% cited).
  - **E11 («Entrevistas de caso»):** MDX loader + ~1,780-word cited guide at
    `/preparacion/guias/entrevistas-de-caso`.
  - **E18 & E16:** Weekly data round script + pinned workflow (`.github/workflows/weekly-data-round.yml`)
    and «Avísame cuando abra» local watchlist + `/alertas` CTA on `/calendario`.

## Next task

1. Finish local Playwright + visual audit, push PR #5, confirm CI 10/10 green, and squash-merge.
2. Human-only launch items owned by Pablo: fill `NEXT_PUBLIC_CONTROLLER_*` & `NEXT_PUBLIC_CONTACT_EMAIL`;
   set backup/restore secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, `restore-drill` env) and switch
   repo private; lawyer review of 13 `[pendiente de revisión legal]` items; friends' agreements;
   recruit 3 named consulting reviewers; trademark search; Resend Verified -> `ALERTS_LIVE=true`.

## Open threads

- Cached `#2`, `#3`, `#4` consulting sources remain queued for a small follow-up claim pass; dated
  salary studies (Hays/Michael Page/Robert Walters) still needed alongside BOE minimums in `sueldos`.
- Unmerged older branches (`fix/csp-wasm-soft-nav`, `claude/rs2-ib-pe-ab2aea`, `claude/nav0-c1-rls-*`)
  and locked `.claude/worktrees/` folders await Pablo's decision.

## Gotchas

- Before pushing: `npm run verify`; after: CI (`supabase-rls` runs in CI only), Vercel, live smoke.
- `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict` blocks launch until real identity env
  vars and named consulting reviewers replace `reviewer: "founder"`.
- WASM stamp covers `config/{rules,lexicon,companies}.yaml` + crates; rebuild `sh crates/cw-wasm/build.sh`.
- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu`.
