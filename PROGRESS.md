# PROGRESS

Last updated: 2026-12-30 (public repo CI restored, PR batch #100–#150 + E2E fixes)

## Current step

`pceba/path` is now public with GitHub Actions green (`check`, `security`, `rust`, `wasm`,
`supabase-rls`). Integrated 46+ PRs in the second batch (`#100`–`#149`, closing `#111` as
superseded by `#143`): Rust/security (`#113` `serde-saphyr`, `#114` `jiff`, `#110` `aws-lc-rs`,
`#132` parallel sources), Supabase RLS/indexes (`#130`, `#139`), CI/hooks (`#102`–`#107`, `#116`),
bundle splits (`#147`, `#148`), a11y/UX improvements, and full-E2E selector fixes.

## Next task

1. Merge `#117`, `#145`, and `#150` once Stitch Loop rebases their WASM binaries onto `#114` (`jiff`).
2. Apply the 7 new Supabase migrations (`supabase db push`) in production (23 total; 16 applied).
3. Give the owner role for `/admin` once Pablo has an account with 2FA.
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
