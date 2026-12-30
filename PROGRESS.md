# PROGRESS

Last updated: 2026-12-30 (new home page, Claude Code / Opus 5.6)

## Current step

**New home page** (`docs/decisions.md` 016), branch `feat/landing-route`: Madrid hero, the same moving
logo wall, sector strips, three stages with a question to try, four promises and the library, joined by
one dotted route. Visual identity v9 and the cleanup are on `main` since PR #49.

## Next task

1. With Pablo's yes, delete the previous home: the files listed at the end of
   `src/components/home/README.md`, `src/app/dev/home-v7` and `e2e/home-v7-sections.spec.ts`.
2. With Pablo's yes, a PR that revokes EXECUTE for anon on the internal Supabase functions
   (`audit_*`, `prevent_*`, `handle_new_user`, `is_admin_aal2`, `current_admin_role`,
   `admin_metrics_summary`).
3. Give the owner role for `/admin` once Pablo has an account with 2FA.
4. Dependabot PRs `#35` (thiserror) and `#42` (TypeScript 7).

## Open threads

- All 15 Supabase migrations are applied in production.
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
