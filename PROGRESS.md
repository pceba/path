# PROGRESS

Last updated: 2026-12-29 (E32-E34: Feature-flagged community Q&A, 18+ peer practice, and 3+ debriefs backend)

## Current step

Branch `feat/e32-e34-community-backend` (isolated worktree, from `main` at `9a0a07a`, after PRs #45 and #46 merged):

- **Supabase migration (`20261229120000_community_and_debriefs.sql`):**
  - Added `profiles.adult_declared_at` + `is_adult_declared()` SQL helper (18+ year check + explicit declaration; zero DNI or full birth date).
  - **E32 Q&A & DSA moderation:** `community_questions`, `community_answers`, `community_reports` (notice & action), and append-only `moderation_actions` (DSA Art. 17 statements of reasons, `aal2` moderator/owner only).
  - **E33 Peer Practice (18+):** `practice_profiles` and `practice_requests` strictly isolated to declared 18+ users.
  - **E34 Interview Debriefs:** `interview_debriefs` (private per-author rows) + `published_interview_debriefs()` aggregate RPC enforcing `having count(*) >= 3` per `(firm_slug, industry_slug)`.
  - Seeded `interview_debriefs` flag (default OFF) in `public.feature_flags`.
- **pgTAP security proofs (`supabase/tests/database/community.test.sql`):** proves 17-year-old block, undeclared adult block, declared 18+ posting, `< 3` vs `>= 3` debrief aggregation threshold, and append-only `moderation_actions`.
- **Feature-flagged APIs & GDPR export:** `GET/POST /api/community/questions`, `POST /api/community/reports`, `GET/POST /api/community/debriefs` (fail-closed `503` until flags enabled), `src/lib/community/` validation + 6 unit tests, and GDPR Art. 20 export updated in `/cuenta/exportar`.

## Next task

1. Confirm CI (`check` + `supabase-rls` pgTAP) is green on the E32–E34 PR and merge into `main`.
2. Clean up temporary worktree `C:\Users\pablo\path-e21` once merged; optionally merge green Dependabot PRs (`#40`, `#41`).

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
