# PROGRESS

Last updated: 2027-01-01 (Spanish UI copy cleanup & CI guardrail)

## Current step

Rewrote leaked English UI copy (`Tracker`, `Exhibit Drill`, `BYOK`, `Newsletter`, `Flags`/`flag`,
`MFA`, raw `founder` reviewer slugs) across public UI components, routes, share formatter, admin
panel/API, 7 metadata files, and 16 MDX guides to plain Spanish (`tú`, direct, no hype). Added
zero-dependency `scripts/ops/check-spanish-copy.mjs` + unit tests and wired it into `npm run verify`
and `.github/workflows/ci.yml`. Updated Vitest and Playwright specs; `npm run verify`, `next build`,
bundle budget, and `e2e:smoke` are green.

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
