# PROGRESS

Last updated: 2026-12-31 (PR batch `#152`–`#210`, 57 merged, 29/29 Supabase migrations live)

## Current step

Integrated 57 PRs across `#152`–`#210` (closing `#155` and `#174` as superseded by `#171` and
`#199`) with `main` CI (`check`, `supabase-rls`, `ci-gate`) and `Security` green. Highlights:
Vercel `main`-only deploys + CI/hooks hardening (`#152`–`#162`), lazy `cw_pdf_wasm` split &
`cw-match` top-K (`#186`, `#196`, `#208`), 6 Supabase migrations (`#164`, `#178`, `#195`, `#198`,
`#200`, `#204`) applied in prod, inline `/admin` TOTP (`#183`), UI leaf imports + Turbopack CSS
chunking + 6 static public routes (`#202`, `#206`, `#210`), and a11y/copy/UX cleanup.

## Next task

1. Run `vercel deploy --prod --yes` once the Vercel Hobby 100/day deployment quota resets (current
   live prod is `path-fcueyg4oo-pablo-builds.vercel.app`; `#156` now prevents PR build quota burn).
2. Give the owner role for `/admin` once Pablo has an account with 2FA (enrollable inline on
   `/admin`).
3. Finish local uncommitted work in `preparacion/ejercicios` in the main workspace.

## Open threads

- Supabase: 29 of 29 migrations applied in production (`ivqwtxwwadwzaffmjnwa`), including RLS
  InitPlan wrapping, postings/admin indexes, recipient eligibility, and community feature-flag RLS.
- Bundle budget on `main`: 52 routes, max First Load JS 191.8 kB (<= 200 kB), max CSS 34.6 kB
  (<= 35 kB), all 6 migrated public pages verified statically prerendered (`check-static-routes`).
- Company profiles still need a human reviewer (`reviewer: pendiente`; next review 2027-06-29).
  KPMG has no head office on its profile because the sources disagree.
- Port 3000 may belong to another project on this machine: run e2e with `BASE_URL` on port 3300.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
