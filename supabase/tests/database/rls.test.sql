-- Row-level security proof for every table in supabase/migrations (R6).
-- Run with `npx supabase test db` against the local stack (CI job "supabase-rls").
-- Outcome based: a denied write may surface as an error (42501) or as 0 affected rows depending
-- on grants vs. policies, so writes are checked by what the table holds afterwards.
-- `no_plan()` on purpose: adding a table to the fixtures should not need a recount.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- Fixtures (as the postgres role, which bypasses RLS)
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'a@example.test', '{"birth_year": 2004}'),
  ('00000000-0000-0000-0000-00000000bb02', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'b@example.test', '{"birth_year": 2003}');

insert into public.consents (id, user_id, privacy_version, terms_version, marketing_opt_in)
values
  ('00000000-0000-0000-0000-0000000c0a01', '00000000-0000-0000-0000-00000000aa01', 'v1', 'v1', true),
  ('00000000-0000-0000-0000-0000000c0a02', '00000000-0000-0000-0000-00000000aa01', 'v1', 'v1', false),
  ('00000000-0000-0000-0000-0000000c0b01', '00000000-0000-0000-0000-00000000bb02', 'v1', 'v1', true);

insert into public.saved_items (user_id, kind, ref)
values
  ('00000000-0000-0000-0000-00000000aa01', 'posting', 'a-item'),
  ('00000000-0000-0000-0000-00000000bb02', 'posting', 'b-item');

insert into public.applications (user_id, firm)
values
  ('00000000-0000-0000-0000-00000000aa01', 'Firm of A'),
  ('00000000-0000-0000-0000-00000000bb02', 'Firm of B');

insert into public.alert_subscriptions (user_id, consent_id, unsubscribe_token)
values
  ('00000000-0000-0000-0000-00000000bb02', '00000000-0000-0000-0000-0000000c0b01',
   '00000000-0000-0000-0000-0000000fb001');

insert into public.postings (source, external_id, source_url, company, title, level, active)
values
  ('test', 'live', 'https://example.test/live', 'Acme', 'Live posting', 'junior', true),
  ('test', 'gone', 'https://example.test/gone', 'Acme', 'Closed posting', 'junior', false);

-- ---------------------------------------------------------------------------------------------
-- Guardrail: a table added later without RLS fails here
-- ---------------------------------------------------------------------------------------------
select is(
  (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity),
  0::bigint,
  'every table in public has row level security enabled'
);

-- Grants, independent of RLS: anon holds no privilege at all on user tables, and nobody but the
-- service role holds a write privilege on postings.
select ok(
  not has_table_privilege('anon', format('public.%I', t), 'select,insert,update,delete,truncate'),
  t || ': anon holds no privilege'
) from unnest(array['profiles', 'consents', 'saved_items', 'applications', 'alert_subscriptions']) as x(t);
select ok(
  not has_table_privilege(r, 'public.postings', 'insert,update,delete,truncate'),
  r || ': no write privilege on postings'
) from unnest(array['anon', 'authenticated']) as x(r);

-- ---------------------------------------------------------------------------------------------
-- anon: no access to user data, read-only live postings
-- ---------------------------------------------------------------------------------------------
set local role anon;

select throws_ok(
  format('select 1 from public.%I', t), '42501', null, t || ': anon cannot read'
) from unnest(array['profiles', 'consents', 'saved_items', 'applications', 'alert_subscriptions']) as x(t);

select throws_ok(
  $$insert into public.saved_items (user_id, kind, ref)
    values ('00000000-0000-0000-0000-00000000aa01', 'posting', 'x')$$,
  '42501', null, 'anon cannot insert into saved_items'
);
select throws_ok(
  $$insert into public.applications (user_id, firm)
    values ('00000000-0000-0000-0000-00000000aa01', 'x')$$,
  '42501', null, 'anon cannot insert into applications'
);
select throws_ok(
  $$insert into public.consents (user_id, privacy_version, terms_version)
    values ('00000000-0000-0000-0000-00000000aa01', 'v1', 'v1')$$,
  '42501', null, 'anon cannot insert into consents'
);
select throws_ok(
  $$insert into public.alert_subscriptions (user_id, consent_id)
    values ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-0000000c0a01')$$,
  '42501', null, 'anon cannot insert into alert_subscriptions'
);

select is(
  (select count(*) from public.postings), 1::bigint, 'anon reads live postings only'
);
select is(
  (select title from public.postings), 'Live posting', 'anon sees the live posting'
);
select throws_ok(
  $$insert into public.postings (source, external_id, source_url, company, title, level)
    values ('test', 'anon', 'https://example.test/x', 'Evil', 'Injected', 'junior')$$,
  '42501', null, 'anon cannot insert postings'
);
do $do$
begin
  update public.postings set title = 'Hacked';
  delete from public.postings;
exception when insufficient_privilege then
  null; -- privilege revoked: also fine
end
$do$;

select throws_ok(
  $$select public.delete_my_account()$$, '42501', null, 'anon cannot call delete_my_account'
);
select throws_ok(
  $$select * from public.alert_recipients()$$, '42501', null, 'anon cannot call alert_recipients'
);
select throws_ok(
  $$select public.alert_weekday_bucket('00000000-0000-0000-0000-000000000001'::uuid)$$,
  '42501', null, 'anon cannot call alert_weekday_bucket'
);

reset role;
select is(
  (select count(*) from public.postings where title in ('Live posting', 'Closed posting')),
  2::bigint,
  'anon updates/deletes left every posting untouched'
);

-- ---------------------------------------------------------------------------------------------
-- user A (authenticated): sees and changes only their own rows
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000aa01", "role": "authenticated"}';

select is((select count(*) from public.profiles), 1::bigint, 'A sees exactly one profile');
select is(
  (select id from public.profiles), '00000000-0000-0000-0000-00000000aa01'::uuid,
  'A sees their own profile'
);
select is((select count(*) from public.consents), 2::bigint, 'A sees only their two consents');
select is((select count(*) from public.saved_items where user_id <> auth.uid()), 0::bigint,
  'A cannot read B''s saved_items');
select is((select count(*) from public.applications where user_id <> auth.uid()), 0::bigint,
  'A cannot read B''s applications');
select is((select count(*) from public.alert_subscriptions), 0::bigint,
  'A cannot read B''s alert subscription');
select is((select count(*) from public.postings), 1::bigint, 'A reads live postings only');

-- Updates and deletes aimed at B's rows match nothing.
with u as (
  update public.profiles set display_name = 'pwned'
  where id = '00000000-0000-0000-0000-00000000bb02' returning 1
)
select is((select count(*) from u), 0::bigint, 'A cannot update B''s profile');
with u as (
  update public.saved_items set ref = 'pwned'
  where user_id = '00000000-0000-0000-0000-00000000bb02' returning 1
)
select is((select count(*) from u), 0::bigint, 'A cannot update B''s saved_items');
with d as (
  delete from public.saved_items
  where user_id = '00000000-0000-0000-0000-00000000bb02' returning 1
)
select is((select count(*) from d), 0::bigint, 'A cannot delete B''s saved_items');

-- «Guardar oferta»: ref is the posting link (up to 500 characters), unique per user and kind.
select lives_ok(
  $$insert into public.saved_items (user_id, kind, ref, data)
    values ('00000000-0000-0000-0000-00000000aa01', 'posting', 'https://example.test/' || repeat('x', 479),
            '{"title": "Analyst", "company": "Firm"}')$$,
  'A can save a posting whose link is 500 characters'
);
select throws_ok(
  $$insert into public.saved_items (user_id, kind, ref)
    values ('00000000-0000-0000-0000-00000000aa01', 'posting', 'https://example.test/' || repeat('x', 480))$$,
  '23514', null, 'a link of 501 characters is refused'
);
select throws_ok(
  $$insert into public.saved_items (user_id, kind, ref)
    values ('00000000-0000-0000-0000-00000000aa01', 'posting', 'a-item')$$,
  '23505', null, 'saving the same posting twice is a unique violation'
);
select lives_ok(
  $$insert into public.saved_items (user_id, kind, ref)
    values ('00000000-0000-0000-0000-00000000aa01', 'posting', 'a-item')
    on conflict (user_id, kind, ref) do nothing$$,
  'the import path (on conflict do nothing) skips duplicates without error'
);
select lives_ok(
  $$insert into public.saved_items (user_id, kind, ref, data)
    values ('00000000-0000-0000-0000-00000000aa01', 'company', 'mckinsey',
            '{"name": "McKinsey & Company", "kind": "Consultoría estratégica"}')$$,
  'A can follow a company in saved_items with kind = company'
);
select throws_ok(
  $$insert into public.saved_items (user_id, kind, ref, data)
    values ('00000000-0000-0000-0000-00000000aa01', 'company', 'mckinsey',
            '{"name": "McKinsey & Company", "kind": "Consultoría estratégica"}')$$,
  '23505', null, 'following the same company twice is a unique violation'
);
with u as (
  update public.applications set firm = 'pwned'
  where user_id = '00000000-0000-0000-0000-00000000bb02' returning 1
)
select is((select count(*) from u), 0::bigint, 'A cannot update B''s applications');
with d as (
  delete from public.applications
  where user_id = '00000000-0000-0000-0000-00000000bb02' returning 1
)
select is((select count(*) from d), 0::bigint, 'A cannot delete B''s applications');
with u as (
  update public.alert_subscriptions set active = false
  where user_id = '00000000-0000-0000-0000-00000000bb02' returning 1
)
select is((select count(*) from u), 0::bigint, 'A cannot update B''s alert subscription');
with d as (
  delete from public.alert_subscriptions
  where user_id = '00000000-0000-0000-0000-00000000bb02' returning 1
)
select is((select count(*) from d), 0::bigint, 'A cannot delete B''s alert subscription');

-- Writing rows for B is rejected.
select throws_ok(
  $$insert into public.saved_items (user_id, kind, ref)
    values ('00000000-0000-0000-0000-00000000bb02', 'posting', 'x')$$,
  '42501', null, 'A cannot insert a saved_item for B'
);
select throws_ok(
  $$insert into public.applications (user_id, firm)
    values ('00000000-0000-0000-0000-00000000bb02', 'x')$$,
  '42501', null, 'A cannot insert an application for B'
);
select throws_ok(
  $$insert into public.consents (user_id, privacy_version, terms_version)
    values ('00000000-0000-0000-0000-00000000bb02', 'v1', 'v1')$$,
  '42501', null, 'A cannot insert a consent for B'
);
select throws_ok(
  $$insert into public.alert_subscriptions (user_id, consent_id)
    values ('00000000-0000-0000-0000-00000000bb02', '00000000-0000-0000-0000-0000000c0b01')$$,
  '42501', null, 'A cannot subscribe B'
);

-- Consents are append-only; profiles cannot be inserted or deleted through the API.
select throws_ok(
  $$delete from public.consents$$, '42501', null, 'consents cannot be deleted by the user'
);
select throws_ok(
  $$update public.consents set marketing_opt_in = true$$, '42501', null,
  'consents cannot be edited by the user'
);
select throws_ok(
  $$delete from public.profiles$$, '42501', null, 'profiles cannot be deleted through the API'
);
select throws_ok(
  $$insert into public.profiles (id, birth_year)
    values ('00000000-0000-0000-0000-0000000000ff', 2000)$$,
  '42501', null, 'profiles cannot be inserted through the API'
);

-- Alert subscriptions: needs a marketing opt-in consent of the same user.
select throws_ok(
  $$insert into public.alert_subscriptions (user_id, consent_id)
    values ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-0000000c0a02')$$,
  '42501', null, 'A cannot subscribe with a consent that has no marketing opt-in'
);
select throws_ok(
  $$insert into public.alert_subscriptions (user_id, consent_id)
    values ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-0000000c0b01')$$,
  '42501', null, 'A cannot subscribe with B''s consent'
);
select lives_ok(
  $$insert into public.alert_subscriptions (user_id, consent_id)
    values ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-0000000c0a01')$$,
  'A can subscribe with their own opt-in consent'
);
select lives_ok(
  $$update public.alert_subscriptions set active = false, include_followed_companies = false$$,
  'A can edit their preferences including include_followed_companies'
);
select throws_ok(
  $$update public.alert_subscriptions set last_sent_at = now()$$, '42501', null,
  'A cannot touch last_sent_at (column grant)'
);
select throws_ok(
  $$update public.alert_subscriptions set unsubscribe_token = gen_random_uuid()$$, '42501', null,
  'A cannot rewrite the unsubscribe token'
);

-- Own rows work (so the denials above are not just a broken fixture).
select lives_ok(
  $$insert into public.applications (user_id, firm)
    values ('00000000-0000-0000-0000-00000000aa01', 'Second firm')$$,
  'A can insert their own application'
);
select is((select count(*) from public.applications), 2::bigint, 'A sees their two applications');

-- Entrepreneurship joined the six industries (migration 20261202090000): both check constraints
-- accept it, still reject an unknown value, and the alert limit is seven industries.
select lives_ok(
  $$update public.applications set industry = 'entrepreneurship' where firm = 'Second firm'$$,
  'an application can be tagged entrepreneurship'
);
select throws_ok(
  $$update public.applications set industry = 'retail' where firm = 'Second firm'$$,
  '23514', null, 'an application industry outside the seven is rejected'
);
select lives_ok(
  $$update public.alert_subscriptions
    set industries = array['entrepreneurship', 'consulting', 'ai', 'data-science',
                           'private-equity', 'investment-banking', 'big-law']$$,
  'an alert subscription can list all seven industries'
);
select throws_ok(
  $$update public.alert_subscriptions set industries = array['retail']$$,
  '23514', null, 'an alert subscription industry outside the seven is rejected'
);

-- Postings are read-only for signed-in users too.
select throws_ok(
  $$insert into public.postings (source, external_id, source_url, company, title, level)
    values ('test', 'auth', 'https://example.test/x', 'Evil', 'Injected', 'junior')$$,
  '42501', null, 'authenticated cannot insert postings'
);
do $do$
begin
  update public.postings set title = 'Hacked';
  delete from public.postings;
exception when insufficient_privilege then
  null;
end
$do$;

select throws_ok(
  $$select * from public.alert_recipients()$$, '42501', null,
  'authenticated cannot call alert_recipients (it exposes e-mail addresses)'
);
select throws_ok(
  $$select public.alert_weekday_bucket('00000000-0000-0000-0000-000000000001'::uuid)$$, '42501', null,
  'authenticated cannot call alert_weekday_bucket'
);

reset role;
select is(
  (select count(*) from public.postings where title in ('Live posting', 'Closed posting')),
  2::bigint,
  'authenticated updates/deletes left every posting untouched'
);

-- ---------------------------------------------------------------------------------------------
-- One-click unsubscribe: the token is the credential
-- ---------------------------------------------------------------------------------------------
set local role anon;
select is(
  public.unsubscribe_alerts('00000000-0000-0000-0000-0000000fffff'), false,
  'unsubscribe with a wrong token changes nothing'
);
select is(
  public.unsubscribe_alerts('00000000-0000-0000-0000-0000000fb001'), true,
  'unsubscribe with the right token works for anon'
);
reset role;
select is(
  (select active from public.alert_subscriptions
   where user_id = '00000000-0000-0000-0000-00000000bb02'),
  false,
  'B''s subscription is now inactive'
);

-- ---------------------------------------------------------------------------------------------
-- Erasure: delete_my_account removes A everywhere and leaves B alone
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000aa01", "role": "authenticated"}';
select lives_ok($$select public.delete_my_account()$$, 'A can delete their account');
reset role;

select is(
  (select count(*) from auth.users where id = '00000000-0000-0000-0000-00000000aa01'), 0::bigint,
  'A is gone from auth.users'
);
select is(
  (select count(*) from (
     select user_id from public.consents
     union all select user_id from public.saved_items
     union all select user_id from public.applications
     union all select user_id from public.alert_subscriptions
     union all select id from public.profiles
   ) r where r.user_id = '00000000-0000-0000-0000-00000000aa01'),
  0::bigint,
  'no row of A survives in any user table'
);
select is(
  (select count(*) from public.applications where user_id = '00000000-0000-0000-0000-00000000bb02'),
  1::bigint,
  'B''s data is untouched'
);

-- ---------------------------------------------------------------------------------------------
-- alert_recipients weekday spread: one bucket (1..5) per subscription, empty on weekends
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select
  ('00000000-0000-0000-0000-00000000cc0' || b::text)::uuid,
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'sub' || b::text || '@example.test',
  '{"birth_year": 2004}'::jsonb
from generate_series(1, 5) as b;

insert into public.consents (id, user_id, privacy_version, terms_version, marketing_opt_in)
select
  ('00000000-0000-0000-0000-0000000c0c0' || b::text)::uuid,
  ('00000000-0000-0000-0000-00000000cc0' || b::text)::uuid,
  'v1', 'v1', true
from generate_series(1, 5) as b;

with candidates as (
  select
    ('00000000-0000-0000-0000-10000000' || lpad(to_hex(g), 4, '0'))::uuid as sub_id,
    public.alert_weekday_bucket(('00000000-0000-0000-0000-10000000' || lpad(to_hex(g), 4, '0'))::uuid) as bucket
  from generate_series(1, 500) as g
),
one_per_bucket as (
  select distinct on (bucket)
    bucket,
    sub_id
  from candidates
  order by bucket, sub_id
)
insert into public.alert_subscriptions (id, user_id, consent_id, active)
select
  sub_id,
  ('00000000-0000-0000-0000-00000000cc0' || bucket::text)::uuid,
  ('00000000-0000-0000-0000-0000000c0c0' || bucket::text)::uuid,
  true
from one_per_bucket;

set local role service_role;

select is(
  (select count(*) from public.alert_subscriptions where active),
  5::bigint,
  'five active subscriptions exist for the weekday spread test'
);
select is(
  (select count(distinct public.alert_weekday_bucket(id)) from public.alert_subscriptions where active),
  5::bigint,
  'the five subscriptions cover every weekday bucket 1..5'
);
select ok(
  (select bool_and(
     (select count(*) from generate_series(1, 7) as d where public.alert_weekday_bucket(s.id) = d) = 1
   ) from public.alert_subscriptions s where s.active),
  'each subscription maps to exactly one day in 1..7 (never Saturday or Sunday)'
);
select is(
  (select count(*) from public.alert_recipients()),
  case
    when extract(isodow from (now() at time zone 'UTC'))::integer between 1 and 5 then 1::bigint
    else 0::bigint
  end,
  'alert_recipients returns only today''s bucket on weekdays and nothing on weekends'
);
select is(
  (select count(*) from public.alert_recipients() r
   where public.alert_weekday_bucket(r.subscription_id)
      <> extract(isodow from (now() at time zone 'UTC'))::integer),
  0::bigint,
  'alert_recipients never returns a subscription from another weekday'
);

reset role;

select * from finish();
rollback;
