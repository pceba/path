# PROGRESS

Last updated: 2026-12-29 (visual identity v9 + cleanup, Claude Code / Opus 5.6)

## Current step

Branch `feat/visual-identity-v9`, with `main` at `151e0d7` merged in, goes to `main` in one PR:

- **Visual identity v9** (`docs/decisions.md` 013 and 014): compact menus, home tools drawn live, guides
  in blocks, cards with fixed zones, `/empresas` with 53 company profiles, photos and scenes.
- **Cleanup** (`docs/decisions.md` 015): unused files, 244 unused exports, dead styles and token aliases
  removed; simulators, drills, AI key step and API answers now share one copy of each piece.
- **Fixed on the way**: `/admin` used eight CSS variables that do not exist, so it had no colours.

## Next task

1. Apply the pending Supabase migrations (see below), then check `/admin` with an owner account.
2. Dependabot PRs `#35` (thiserror) and `#42` (TypeScript 7).

## Open threads

- **The connected Supabase project stops at `20261129090000`**: the ten migrations from `20261201120000`
  to `20261229120000` are in the repo but not in the database. Until they run, campaigns metrics,
  newsletter, sponsorships, submissions, `/admin` and community cannot work there.
- Company profiles still need a human reviewer (`reviewer: pendiente`; next review 2027-06-29). KPMG has
  no head office on its profile because the sources disagree.
- Port 3000 may belong to another project on this machine: run e2e with `BASE_URL`, `DEV_URL` and
  `FIXTURE_URL` against servers on other ports.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
