# PROGRESS

Last updated: 2026-12-30 (PR integration batch #54–#98 + mobile E2E fixes)

## Current step

Integrated 44 PRs (`#54`–`#98`, excluding `#61` closed as superseded by `#95`) covering a11y live
regions and focus management, WASM Web Worker offloading, security/CSP/CSRF hardening, Supabase
RLS/index/RPC migrations, bundle and CI improvements. Local `verify`, `build`, `bundle-budget`,
`check-sponsorships`, `e2e:smoke`, and affected mobile-375/desktop E2E suites are green.

## Next task

1. Increase/reset GitHub Actions spending limit and re-run `CI` on `main` (specifically `supabase-rls`
   for migrations from `#80`, `#84`, `#92`).
2. Apply the 5 new Supabase migrations (`supabase db push`) in production (21 total; 16 applied).
3. Give the owner role for `/admin` once Pablo has an account with 2FA.
4. Dependabot PRs `#35` (thiserror) and `#42` (TypeScript 7).

## Open threads

- Supabase: 16 of 21 migrations applied in prod; 5 new (`#58`, `#64`, `#80`, `#84`, `#92`) pending push.
- GitHub Actions hit its account spending limit around `#76`; Vercel Hobby also hit its daily build
  rate limit at `#97`. Re-run CI on `main` once quota is available.
- The nightly secret scan uses exact-line ignores in `.gitleaksignore`; only add after confirming fake.
- Company profiles still need a human reviewer (`reviewer: pendiente`; next review 2027-06-29). KPMG has
  no head office on its profile because the sources disagree.
- Port 3000 may belong to another project on this machine: run e2e with `BASE_URL`, `DEV_URL` and
  `FIXTURE_URL` against servers on other ports, and against `next start`.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
