# PROGRESS

Last updated: 2026-12-30 (cleanup and database permissions, Claude Code / Opus 5.6)

## Current step

The site is on the harmony pass (`docs/decisions.md` 017, PR #51) on top of the new home (PR #50) and
visual identity v9 (PR #49). After it, two small PRs: the previous home and the last unused pieces are
gone, and the internal Supabase functions are closed to visitors (`supabase/README.md`, "Who can call what").

## Next task

1. Give the owner role for `/admin` once Pablo has an account with 2FA.
2. Dependabot PRs `#35` (thiserror) and `#42` (TypeScript 7).

## Open threads

- Supabase: all 16 migrations are applied in production.
- The nightly secret scan is green again: its one finding was an invented key in a unit test, accepted by
  exact line in `.gitleaksignore`. Add a line there only after checking the value is not real.
- Company profiles still need a human reviewer (`reviewer: pendiente`; next review 2027-06-29). KPMG has
  no head office on its profile because the sources disagree.
- Port 3000 may belong to another project on this machine: run e2e with `BASE_URL`, `DEV_URL` and
  `FIXTURE_URL` against servers on other ports, and against `next start`: under `next dev` the first
  visit to a route can take longer than a test waits.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
