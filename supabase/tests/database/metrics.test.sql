-- Aggregate metrics_daily and bump_metric proof.
-- Run with `npx supabase test db` against the local stack (CI job "supabase-rls").
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- Schema & RLS guardrails
-- ---------------------------------------------------------------------------------------------
select is(
  (select rowsecurity from pg_tables where schemaname = 'public' and tablename = 'metrics_daily'),
  true,
  'metrics_daily has row level security enabled'
);

select ok(
  not has_table_privilege(r, 'public.metrics_daily', 'select,insert,update,delete,truncate'),
  r || ': holds no table privilege on metrics_daily'
) from unnest(array['anon', 'authenticated']) as x(r);

-- ---------------------------------------------------------------------------------------------
-- anon cannot read or mutate public.metrics_daily directly
-- ---------------------------------------------------------------------------------------------
set local role anon;

select throws_ok(
  $$select 1 from public.metrics_daily$$,
  '42501', null, 'anon cannot select from metrics_daily'
);
select throws_ok(
  $$insert into public.metrics_daily (day, key, count) values (current_date, 'page:/', 1)$$,
  '42501', null, 'anon cannot insert into metrics_daily'
);
select throws_ok(
  $$update public.metrics_daily set count = 99$$,
  '42501', null, 'anon cannot update metrics_daily'
);
select throws_ok(
  $$delete from public.metrics_daily$$,
  '42501', null, 'anon cannot delete from metrics_daily'
);

-- ---------------------------------------------------------------------------------------------
-- bump_metric rejects invalid keys with 22023 (invalid_parameter_value)
-- ---------------------------------------------------------------------------------------------
select throws_ok(
  $$select public.bump_metric(null::text)$$,
  '22023', null, 'bump_metric rejects null'
);
select throws_ok(
  $$select public.bump_metric('')$$,
  '22023', null, 'bump_metric rejects empty string'
);
select throws_ok(
  $$select public.bump_metric('page:/Industrias')$$,
  '22023', null, 'bump_metric rejects uppercase characters'
);
select throws_ok(
  $$select public.bump_metric('page:/industrias?utm=1')$$,
  '22023', null, 'bump_metric rejects query strings'
);
select throws_ok(
  $$select public.bump_metric('page:' || repeat('a', 81))$$,
  '22023', null, 'bump_metric rejects keys longer than 80 characters after prefix'
);
select throws_ok(
  $$select public.bump_metric('user:12345')$$,
  '22023', null, 'bump_metric rejects unknown prefix'
);
select throws_ok(
  $$select public.bump_metric('page:')$$,
  '22023', null, 'bump_metric rejects empty key suffix'
);

-- ---------------------------------------------------------------------------------------------
-- Valid bump_metric calls as anon increment daily count
-- ---------------------------------------------------------------------------------------------
select lives_ok(
  $$select public.bump_metric('page:/industrias/consultoria')$$,
  'anon can call bump_metric for a valid page key (1st call)'
);
select lives_ok(
  $$select public.bump_metric('page:/industrias/consultoria')$$,
  'anon can call bump_metric for a valid page key (2nd call)'
);
select lives_ok(
  $$select public.bump_metric('campaign:club-demo')$$,
  'anon can call bump_metric for a valid campaign key'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- authenticated cannot read or mutate public.metrics_daily directly
-- ---------------------------------------------------------------------------------------------
set local role authenticated;

select throws_ok(
  $$select 1 from public.metrics_daily$$,
  '42501', null, 'authenticated cannot select from metrics_daily'
);
select throws_ok(
  $$insert into public.metrics_daily (day, key, count) values (current_date, 'page:/', 1)$$,
  '42501', null, 'authenticated cannot insert into metrics_daily'
);
select throws_ok(
  $$update public.metrics_daily set count = 99$$,
  '42501', null, 'authenticated cannot update metrics_daily'
);
select throws_ok(
  $$delete from public.metrics_daily$$,
  '42501', null, 'authenticated cannot delete from metrics_daily'
);

select lives_ok(
  $$select public.bump_metric('tool:encaje')$$,
  'authenticated can call bump_metric for a valid tool key'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- Verify accumulated counts as postgres / service_role
-- ---------------------------------------------------------------------------------------------
select is(
  (select count from public.metrics_daily
   where day = current_date and key = 'page:/industrias/consultoria'),
  2::bigint,
  'calling bump_metric twice increments count to 2'
);
select is(
  (select count from public.metrics_daily
   where day = current_date and key = 'campaign:club-demo'),
  1::bigint,
  'campaign:club-demo count is 1'
);

set local role service_role;
select is(
  (select count from public.metrics_daily
   where day = current_date and key = 'tool:encaje'),
  1::bigint,
  'service_role reads tool:encaje count of 1'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- Daily distinct-key cardinality cap (500 keys/day)
-- ---------------------------------------------------------------------------------------------
insert into public.metrics_daily (day, key, count)
select
  current_date,
  'page:/cap-fill-' || g::text,
  1
from generate_series(
  1,
  500 - (select count(*)::integer from public.metrics_daily where day = current_date)
) as g;

select is(
  (select count(*) from public.metrics_daily where day = current_date),
  500::bigint,
  'setup fills metrics_daily to the 500-key daily cap'
);

set local role anon;

select lives_ok(
  $$select public.bump_metric('page:/overflow-key')$$,
  'bump_metric is a silent no-op for a new key once 500 daily keys exist'
);
select lives_ok(
  $$select public.bump_metric('page:/industrias/consultoria')$$,
  'bump_metric still increments an existing key when at the 500-key daily cap'
);

reset role;

select is(
  (select count(*) from public.metrics_daily
   where day = current_date and key = 'page:/overflow-key'),
  0::bigint,
  'overflow key is not inserted past the 500-key daily cap'
);
select is(
  (select count(*) from public.metrics_daily where day = current_date),
  500::bigint,
  'daily distinct key count stays capped at 500'
);
select is(
  (select count from public.metrics_daily
   where day = current_date and key = 'page:/industrias/consultoria'),
  3::bigint,
  'existing key still increments to 3 at the daily cap'
);

select * from finish();
rollback;
