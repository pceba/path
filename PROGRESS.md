# PROGRESS

Last updated: 2026-12-30 (inline TOTP setup and verification on `/admin` gate)

## Current step

Added inline TOTP enrollment and 6-digit verification directly to the `/admin` gate (`AdminMfaGate`,
`/api/admin/mfa/enroll`, `/api/admin/mfa/verify`, `getAdminMfaGateState`) and preserved `/admin`
as an allowed post-login redirect target (`sanitizeAuthRedirect` in `/entrar` and `/auth/callback`).
Replaced the dead-end `aal2` jargon message with plain Spanish copy while keeping `aal2` RLS
enforcement and the cookie-bound server Supabase client intact.

## Next task

1. Merge `#117`, `#145`, and `#150` once Stitch Loop rebases their WASM binaries onto `#114` (`jiff`).
2. Apply the 7 new Supabase migrations (`supabase db push`) in production (23 total; 16 applied).
3. Give the owner role for `/admin` once Pablo has an account with 2FA (now enrollable inline on `/admin`).
4. Dependabot PRs (`#42` TypeScript 7, `#146` Cargo minor-and-patch).

## Open threads

- Supabase: 16 of 23 migrations applied in prod; 7 new (`#58`, `#64`, `#80`, `#84`, `#92`, `#130`,
  `#139`) passed CI `supabase-rls` pgTAP and are pending `supabase db push`.
- Full 2-shard Playwright `e2e` runs nightly (`37 2 * * *` UTC) or via `workflow_dispatch`
  (`full_e2e: true`); `e2e:smoke` runs on every PR (`#107`).
- Company profiles still need a human reviewer (`reviewer: pendiente`; next review 2027-06-29). KPMG has
  no head office on its profile because the sources disagree.
- Port 3000 may belong to another project on this machine: run e2e with `BASE_URL`, `DEV_URL` and
  `FIXTURE_URL` against `next start` on other ports.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
