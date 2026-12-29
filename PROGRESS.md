# PROGRESS

Last updated: 2026-12-29 (Agile verify + PR smoke E2E split)

## Current step

Branch `chore/agile-verify-and-ci` (from `main` at `2cbcdfb`, after PRs #43 and #44 merged):

- **Fast local verify:** `npm run verify` now runs `typecheck`, `lint`, `format:check`, `vitest` (677 unit tests), and `check-wasm-stamp` (~70 s total, no browser or Next build needed for small edits).
- **Smoke E2E (`npm run e2e:smoke`):** added `scripts/e2e-smoke.mjs` and `E2E_SMOKE=1` mode in `playwright.config.ts` (single production server on `:3000`, `desktop` project only; runs `home`, `plumbing`, `security` — 46 passed in ~52 s).
- **Full local check (`npm run verify:full`):** runs `verify` + `next build` + `bundle-budget` + `check-sponsorships` + `e2e:smoke`.
- **CI split (`.github/workflows/ci.yml`):** PRs run `e2e:smoke`; pushes to `main` and manual `workflow_dispatch` runs execute the full 66-spec Playwright suite.
- **Agent guidance (`AGENTS.md`):** updated workflow instructions to use fast `verify` by default and `verify:full` / targeted specs only when needed.

## Next task

1. Merge `chore/agile-verify-and-ci` into `main` once CI is green.
2. Next feature options (disjoint from design work): E21 (`submissions` inbox + thin `/admin` with MFA/audit log), E32–E34 community behind feature flags, or Dependabot PR cleanup (`#35`, `#40`, `#41`, `#42`).

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
