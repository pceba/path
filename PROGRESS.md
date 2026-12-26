# PROGRESS

Last updated: 2026-12-26 (Wave 2 complete: PRs #23, #31-#34 merged, 7/7 industries live)

## Current step

`main` (`16f6291`, Production Ready at `https://pathcareers.app`, 571/571 unit tests):

- **Dependabot `#23` (`fa3e080`):** 9 npm minor/patch updates incl. Next `16.5.3` security fixes.
- **PR #31 (`6810abb`, PR 6):** Hero fits 100 % above the fold at `1280x720`, 4th `IA & Data` tab
  in `HeroShowcase`, refreshed snapshots, plus Dependabot `#16` (`taiki-e/install-action`) and
  `#29` (6 Cargo bumps + `rustls` deprecation fix + rebuilt WASM & `INPUTS.sha256`).
- **PR #32 (`1da17fb`, PR 7):** **E35** Private Equity v2 (60 claims, 4-step LBO exercise) &
  Emprendimiento v2 (60 claims, 4-step Unit Economics/Runway/Burn Multiple/Cap Table exercise).
  Path is now **7/7 live industries** (0 outlines across 70 chapters; all non-Consultoría `noindex`).
- **PR #33 (`f332477`, PR 8):** **E25** filtered `.ics` export + `/eventos` cross-link on
  `/calendario`; **E29** `/comunidad/reto-path` page; zero-tracking "Copiar resultado" share cards
  on `/diagnostico` and `ExhibitDrill`.
- **PR #34 (`16f6291`, PR 9):** **E27** `sponsorships` migration + strict RLS + pgTAP (`supabase-rls`
  green), **E28** `Path Semanal` labeled sponsor block (`emails/path-semanal.ts`), CI guardrail
  (`scripts/ops/check-sponsorships.mjs`), and CLS/overflow/WCAG 2.2 AA audit (`e2e/perf-audit.spec.ts`).

## Next task

1. Optional technical polish: fold newly opened Dependabot `#35` (`thiserror` `2.0.21 -> 2.0.23`,
   needs local WASM stamp rebuild) when convenient; keep `#12` (`typescript 7`) ignored.
2. Apply migration `20261226090000_sponsorships.sql` to production Supabase before enabling
   `NEXT_PUBLIC_SPONSORSHIPS_ENABLED=true` in 2027-2028.
3. Advance next unlocked Phase D/F items (`E21` thin `/admin` inbox when first submissions arrive)
   or complete Pablo's human launch queue below.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
