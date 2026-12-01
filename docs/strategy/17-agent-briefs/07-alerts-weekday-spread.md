---
slug: alerts-weekday-spread
model: deepseek-v4-pro
reviewer: agy
needs-decisions: [D11]
deps-approved: false
port: none
owned:
  - supabase/migrations/*_alert_recipients_weekday.sql # new, one file
  - supabase/tests/database/rls.test.sql # only the alert_recipients assertions
  - .github/workflows/alerts.yml
  - crates/cw-alerts/** # only if the per-run cap lives there
  - docs/decisions.md # append ADR-007 only
read-only:
  - supabase/migrations/20261127180000_alert_subscriptions.sql
  - docs/strategy/10-scaling-and-providers.md
---

# Spread the weekly alert digest over five weekdays

## Why

Resend Free sends 100 emails a day [S7], shared with magic links, and today every digest goes out
on Monday with a cap of 90 per run (ADR-005): around 80-90 subscribers the digest stops reaching
everyone (`10` §1). Spreading subscribers over Monday-Friday multiplies capacity by five at no
cost, and keeps "at most one email a week per person".

## Do

1. New migration replacing `public.alert_recipients()` (same signature, same grants: service role
   only) so it returns only subscriptions whose bucket matches today:
   `(abs(hashtext(s.id::text)) % 5) + 1 = extract(isodow from now())::int`, and nothing on Saturday
   and Sunday. Keep the existing order. A subscription never changes bucket.
2. pgTAP: with fixed test data, each subscription appears on exactly one weekday; the function
   still refuses `anon` and `authenticated`.
3. `alerts.yml`: remove the Monday-only gate; run Monday-Friday after a successful postings run
   (keep the `ALERTS_LIVE` guard and dry-run rules exactly as they are); update the header comment.
4. Lower the per-run cap from 90 to **80** (find where it is set: crate or workflow) so magic links
   keep at least 20 a day of headroom.
5. Append **ADR-007** to `docs/decisions.md`: context, decision (weekday buckets, cap 80), why, and
   the next trigger (Resend Pro at ~300 subscribers, `18` §4).

## Do not

- Change the digest content, ranking or the 7-day first look-back.
- Touch `ALERTS_LIVE`.

## Done when

- pgTAP tests pass in CI (`supabase-rls`); `cargo test -p cw-alerts` passes if the crate changed.
- A manual dry run on a weekday reports only that day's bucket in its counts.

## Checks

```powershell
npx prettier --check .
cargo +stable-x86_64-pc-windows-gnu test -p cw-alerts   # only if the crate changed
node scripts/agent/check-ownership.mjs docs/strategy/17-agent-briefs/07-alerts-weekday-spread.md
# supabase-rls runs in CI only (no Docker locally): say so in the handover
```

## Stop and ask if

- `hashtext` is not available in the Supabase Postgres version (then use `md5` on the id).
- The cap is enforced in more than one place.
