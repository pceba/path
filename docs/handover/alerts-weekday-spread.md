# Handover: alerts-weekday-spread (Brief 07)

## Summary

Spread the weekly alert digest evenly across Monday–Friday to multiply Resend Free tier capacity
by five while preserving at most one email a week per subscriber and keeping 20 emails/day of
headroom for auth magic links.

## Files changed

- `supabase/migrations/20261203090000_alert_recipients_weekday.sql` (new): added
  `public.alert_weekday_bucket(uuid)` (`(abs(hashtext(p_id::text)::bigint) % 5)::integer + 1`,
  avoiding `int4` `abs(INT_MIN)` overflow; revoked from `public`, `anon`, `authenticated`, granted
  to `service_role`) and replaced `public.alert_recipients()` (same signature, `security definer`,
  `set search_path = public, auth, pg_temp`, same `order by` and grants) to return only active
  subscriptions matching today's UTC ISO weekday (`1..5`) and nothing on weekends (`6..7`).
- `supabase/tests/database/rls.test.sql`: added `42501` privilege checks for `anon` and
  `authenticated` on `public.alert_weekday_bucket`, plus a deterministic weekday-bucket test
  covering all five buckets `1..5` and verifying `alert_recipients()` returns only today's bucket
  on weekdays and zero rows on weekends.
- `.github/workflows/alerts.yml`: replaced the Monday-only gate with a Monday–Friday (`1..5` UTC)
  weekday gate (`workflow_dispatch` still bypasses it), updated header comments, and left
  `workflow_run`, `ALERTS_LIVE` guard, and dry-run logic unchanged.
- `crates/cw-alerts/src/run.rs`: lowered `DEFAULT_MAX_EMAILS` from `90` to `80` (20/day magic-link
  headroom), updated doc comments, and updated unit tests to assert `DEFAULT_MAX_EMAILS == 80`.
- `docs/decisions.md`: appended `## ADR-007: Spread weekly alert digests over five weekdays (2026-12-03)`.

## Checks run

- `cargo +stable-x86_64-pc-windows-gnu test -p cw-alerts`: passed (17 passed, 0 failed).
- `npx prettier --check .github/workflows/alerts.yml docs/decisions.md docs/handover/alerts-weekday-spread.md`:
  passed ("All matched files use Prettier code style!").
- `npx prettier --check .`: exited 1 due to two pre-existing unowned files
  (`scripts/agent/check-deps.mjs`, `scripts/agent/check-ownership.mjs`); none of the edited files
  had issues.
- `node scripts/agent/check-ownership.mjs docs/strategy/17-agent-briefs/07-alerts-weekday-spread.md`:
  failed in this environment (`spawnSync git ENOENT`); run from a shell with `git` in `PATH`.

## Notes for Pablo

- **`supabase-rls` runs in CI only**: Docker is not running locally, so the new SQL migration and
  pgTAP assertions in `supabase/tests/database/rls.test.sql` could not be executed locally and must
  be verified by the `supabase-rls` CI job after pushing.
- A manual `workflow_dispatch` dry run on a weekday will report only that day's bucket in counts.
