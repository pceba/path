# PROGRESS

Last updated: 2026-12-29 (E21: Submissions inbox + thin /admin with MFA and append-only audit log)

## Current step

Branch `feat/e21-submissions-and-admin` (isolated worktree, from `main` at `42fecf5`):

- **Supabase migration (`20261229090000_admin_and_submissions.sql`):** added `admin_roles`, `audit_log` (append-only via DB trigger + grants), `submissions` (`asociacion`, `evento`, `correccion`, `empresa`, `patrocinio`), `feature_flags` (seeded off by default), `submit_public_submission` public intake RPC (with 100/hour flood brake, zero `service_role` in web app), `is_admin_aal2` MFA helper, and `admin_metrics_summary` RPC (preserving zero direct table grants on `metrics_daily`).
- **pgTAP security proofs (`supabase/tests/database/admin_submissions.test.sql`):** proves anon intake, normal user isolation, `aal1` admin block, `editor` vs `owner` permissions, automatic audit-log triggers, and append-only enforcement.
- **API & session guard:** `POST /api/submissions` (with honeypot + validation), `PATCH /api/admin/submissions/[id]`, `PATCH /api/admin/flags/[key]`, `src/lib/admin/session.ts` (`aal2` + `admin_roles`), `src/lib/admin/validation.ts` + 7 unit tests, and `/admin` proxy auth refresh.
- **Thin `/admin` UI (`src/app/(admin)/`):** `noindex`, self-contained styles using existing tokens (zero edits to `tokens.css`, `ui/`, `nav/`, or public pages), with Bandeja, Flags, Métricas, and Auditoría tabs.
- **GDPR export guard (`src/lib/supabase/export.test.ts`):** distinguishes internal admin tables (`on delete cascade/set null`) from student-data export tables.

## Next task

1. Confirm CI (`check` + `supabase-rls` pgTAP) is green on the E21 PR and merge into `main`.
2. Next feature options: E32–E34 community behind feature flags, or Dependabot PR cleanup (`#35`, `#40`, `#41`, `#42`).

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
