-- The engine learned a seventh industry, `entrepreneurship` (site slug `emprendimiento`;
-- docs/briefs/engine_emprendimiento.md). Widen the two check constraints that listed the original
-- six: `applications.industry` and `alert_subscriptions.industries` (whose cardinality limit is
-- the number of industries). Non-destructive: every row that passed the old check passes the new
-- one, and the old migrations stay untouched. `postings.industry` has no check (the pipeline
-- writes the Rust enum's kebab-case name), so it needs nothing.
--
-- The dropped names are the ones Postgres gives an unnamed column check (`<table>_<column>_check`);
-- the RLS tests (supabase/tests/database/rls.test.sql) fail if an old check were left behind.
alter table public.applications drop constraint if exists applications_industry_check;
alter table public.applications add constraint applications_industry_check check (
  industry is null
  or industry in (
    'consulting', 'ai', 'data-science', 'private-equity', 'investment-banking', 'big-law',
    'entrepreneurship'
  )
);

alter table public.alert_subscriptions drop constraint if exists alert_subscriptions_industries_check;
alter table public.alert_subscriptions add constraint alert_subscriptions_industries_check check (
  cardinality(industries) <= 7
  and industries <@ array[
    'consulting', 'ai', 'data-science', 'private-equity', 'investment-banking', 'big-law',
    'entrepreneurship'
  ]
);
