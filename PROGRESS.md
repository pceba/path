# PROGRESS

Last updated: 2026-12-26 (Autonomous overnight run complete, all 5 PR blocks merged)

## Current step

All 5 overnight PRs and 5 green Dependabot updates are squash-merged to `main` (`89e3f5e`,
production live on `https://pathcareers.app`):

- **PR #24 (`8e10a1e`):** Hero redesign with dual above-the-fold CTAs (`/encaje`, `/industrias`),
  4-point trust micro-bar, and interactive **Expediente España** showcase (cited BOE / Michael Page
  / Signium data) + Home, `/industrias`, `/industrias/consultoria`, and `/encaje` polish.
- **PR #25 (`4340a5a`):** Private repo D3 (`LICENSE` proprietary, `content/LICENSE` CC BY-NC-SA
  4.0, `/contribuir` via contact email) + Security CI 100% green (`gitleaks`, `osv-scanner`,
  `cargo-deny`, `serde_json` + WASM stamp, `minimatch`), CI `check` timeout raised to 30m.
- **PR #26 (`89e3f5e`):** Batch 5A — E31 **Inteligencia Artificial** (50 claims) & **Data Science**
  (45 claims) v2 guides live (10/10 chapters each, `noindex` kept until named reviewer sign-off).
- **PR #27 (`5abdfe1`):** Batch 5B — Interactive **Exhibit Drill** with 90s timed sprint, instant
  step-by-step feedback, and local browser progress (`localStorage`) on `/preparacion/ejercicios`.
- **PR #28 (`37a784e`):** `launch-check.mjs --strict` (5/7 automated gates green; `pin-actions.mjs`
  clean) + one-click filter reset in empty states on `/preparacion`, `/calendario`, and `/ofertas`.
- **Dependabot merged:** `#6` (`b255b43`), `#8` (`417fb9a`), `#9` (`c11281f`), `#17` (`243a005`),
  `#11` (`ebf31c0`). Triaged `#12` (`typescript 7`, incompatible).

## Next task

1. Merge Dependabot `#23` (9 npm minor/patch updates incl. Next `16.5.3` security fixes) once CI
   finishes green, and handle `#16` / `#29` (Cargo minor/patch requires local WASM rebuild).
2. Optional next product boost: add IA & Data Science tabs to `HeroShowcase` or advance Phase E
   items (`E27`-`E29` / `E35`) from `docs/strategy/19-backlog.md`.
3. Complete Pablo's human-only launch queue below before flipping `NEXT_PUBLIC_INDEXABLE=true`.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` clauses, friends' agreements, trademark
  search (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA & DS).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
