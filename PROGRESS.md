# PROGRESS

Last updated: 2026-12-29 (visual identity v9, Claude Code / Opus 5.6)

## Current step

Branch `feat/visual-identity-v9` (from `main` at `42fecf5`), not pushed yet. Same palette, new way of
laying out information (`docs/decisions.md` 013 and 014):

- **Menus** in two compact columns that fit a 650 px high window.
- **Home**: the tools panel renders the real components with sample data, no screenshots to go stale.
- **Guides**: a chapter opens with a photo and cited key figures, then one block per idea.
- **Candidaturas, eventos, calendario, ofertas, industrias**: cards with fixed zones and firm logos.
- **Company profiles**: `/empresas` (53 firms, every fact with its source) and `/empresas/[slug]`, linked
  from guides, postings, calendar, logo wall and search. The sponsor page moved to `/para-empresas`.
- **Images**: a drawn scene per page (`src/components/art`) and free photos (`docs/credits.md`).
- **Fixed on the way**: Práctica con IA scrolled the page down on load.

## Next task

1. Pablo reviews the branch, then push and open the PR (CI: `e2e:smoke` and `supabase-rls`).
2. After the merge: E21 (`submissions` inbox + thin `/admin`), or Dependabot PRs `#35`, `#40`–`#42`.

## Open threads

- `public/photos/tools/*.jpg` and `src/components/home/tools/capture-screens.mjs` are unused: delete them
  if Pablo agrees.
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
