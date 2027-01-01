# PROGRESS

Last updated: 2027-01-01 (Jan 1 PR batches, Claude Code / Opus 5.6)

## Current step

Integrated 78 open PRs in two grouped batches to protect the Vercel Hobby quota and storage:
batch 1 (`#292`, 13 infra/CI/security/Rust/WASM PRs) and batch 2 (65 web/UI/content/Supabase PRs,
`#213`-`#291`). Cross-PR fixes in batch 2: 4 migrations renamed to unique `20270101090x00`
timestamps, `Application` fixtures extended with contact + checklist fields, and `/dev/encaje` moved
under `(public)/dev` so it no longer bundles a second `<Shell>` (200.5 -> 184.1 kB First Load JS).

## Next task

1. Review the PRs opened after the batch: `#293` (CSRF guard + admin role check on MFA routes, look
   at it first) and Dependabot `#294`-`#299` (`jiff` 1.x is a major bump).
2. Finish local uncommitted work in `preparacion/ejercicios` in the main workspace, then pull `main`.
3. Give the owner role for `/admin` once Pablo has an account with 2FA (enrollable on `/admin`).

## Open threads

- `#279` (single-pass Latin folder in `cw-classify`) stays open: its `.wasm` conflicts with `#283`
  and needs a rebuild on Linux (`sh crates/cw-wasm/build.sh`).
- Supabase (`ivqwtxwwadwzaffmjnwa`): 33 migrations in the repo. The last 4 (`20270101090000`-`090300`)
  are additive and go to production with this merge; confirm with `supabase migration list`.
- Bundle budget: 59 routes, max First Load JS 189.1 kB (<= 200), max CSS 33.5 kB (<= 35). Static
  routes are now discovered from the build; only 4 public routes may be dynamic.
- Company profiles still need a human reviewer (`reviewer: pendiente`; next review 2027-06-29).
- Port 3000 may belong to another project on this machine: run e2e with `BASE_URL` on port 3300.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
