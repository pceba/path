# PROGRESS

Last updated: 2026-12-29 (DSA moderation + sponsorships in /admin, Q&A answers & 18+ peer practice APIs)

## Current step

Branch `feat/admin-moderation-and-community-apis` (isolated worktree, from `main` at `722d304`, after PRs #40, #41, #45, #46, #47 merged):

- **Community APIs (fail-closed behind `feature_flags`):**
  - `GET/POST /api/community/questions/[id]/answers` (Q&A answers, 18+ posting under `community_questions` flag).
  - `GET/PUT /api/community/practice` (18+ peer practice profiles under `peer_practice` flag).
  - `GET/POST /api/community/practice/requests` (18+ peer practice requests under `peer_practice` flag).
  - Extended `src/lib/community/validation.ts` + 10 unit tests (`validation.test.ts`).
- **Admin DSA moderation & sponsorships:**
  - `POST /api/admin/moderation` (`owner`/`moderator` with `aal2`): records append-only `moderation_actions` with mandatory DSA Art. 17 statement of reasons, updates target content visibility, and resolves/dismisses `community_reports`.
  - Extended `/admin` (`src/app/(admin)/admin/`) with `Moderación DSA` and `Patrocinios` tabs (still zero edits to `tokens.css`, `ui/`, `nav/`, or public pages).

## Next task

1. Confirm CI is green on the new PR and merge into `main`.
2. Clean up temporary worktree `C:\Users\pablo\path-e21` once merged.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
