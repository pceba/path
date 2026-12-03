-- E26: pgTAP security and retention tests for 24-month inactive-account cleanup.
-- Run with `npx supabase test db` against the local stack (CI job "supabase-rls").
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- 1. Privilege guardrails: anon and authenticated cannot execute any cleanup RPC
-- ---------------------------------------------------------------------------------------------
select ok(
  not has_function_privilege(
    r,
    'public.inactive_accounts_to_notify(timestamptz, integer)',
    'execute'
  ),
  r || ': holds no execute privilege on inactive_accounts_to_notify'
) from unnest(array['anon', 'authenticated']) as x(r);

select ok(
  not has_function_privilege(
    r,
    'public.mark_inactive_notice_sent(uuid, timestamptz)',
    'execute'
  ),
  r || ': holds no execute privilege on mark_inactive_notice_sent'
) from unnest(array['anon', 'authenticated']) as x(r);

select ok(
  not has_function_privilege(
    r,
    'public.inactive_accounts_to_delete(timestamptz, integer, integer)',
    'execute'
  ),
  r || ': holds no execute privilege on inactive_accounts_to_delete'
) from unnest(array['anon', 'authenticated']) as x(r);

select ok(
  has_function_privilege(
    'service_role',
    'public.inactive_accounts_to_notify(timestamptz, integer)',
    'execute'
  ),
  'service_role can execute inactive_accounts_to_notify'
);

select ok(
  has_function_privilege(
    'service_role',
    'public.mark_inactive_notice_sent(uuid, timestamptz)',
    'execute'
  ),
  'service_role can execute mark_inactive_notice_sent'
);

select ok(
  has_function_privilege(
    'service_role',
    'public.inactive_accounts_to_delete(timestamptz, integer, integer)',
    'execute'
  ),
  'service_role can execute inactive_accounts_to_delete'
);

-- ---------------------------------------------------------------------------------------------
-- 2. Direct invocation checks for anon and authenticated (must throw 42501)
-- ---------------------------------------------------------------------------------------------
set local role anon;

select throws_ok(
  $$select * from public.inactive_accounts_to_notify('2026-12-04T07:00:00Z'::timestamptz)$$,
  '42501',
  null,
  'anon cannot call inactive_accounts_to_notify'
);

select throws_ok(
  $$select public.mark_inactive_notice_sent('00000000-0000-0000-0000-000000001001'::uuid)$$,
  '42501',
  null,
  'anon cannot call mark_inactive_notice_sent'
);

select throws_ok(
  $$select * from public.inactive_accounts_to_delete('2026-12-04T07:00:00Z'::timestamptz)$$,
  '42501',
  null,
  'anon cannot call inactive_accounts_to_delete'
);

reset role;
set local role authenticated;

select throws_ok(
  $$select * from public.inactive_accounts_to_notify('2026-12-04T07:00:00Z'::timestamptz)$$,
  '42501',
  null,
  'authenticated cannot call inactive_accounts_to_notify'
);

select throws_ok(
  $$select public.mark_inactive_notice_sent('00000000-0000-0000-0000-000000001001'::uuid)$$,
  '42501',
  null,
  'authenticated cannot call mark_inactive_notice_sent'
);

select throws_ok(
  $$select * from public.inactive_accounts_to_delete('2026-12-04T07:00:00Z'::timestamptz)$$,
  '42501',
  null,
  'authenticated cannot call inactive_accounts_to_delete'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- 3. Deterministic fixtures relative to v_now = 2026-12-04T07:00:00Z
--    a) 1001: active user (signed in 1 month ago) -> neither notified nor deleted
--    b) 1002: 23.5 months inactive, no notice -> notified, NOT deleted
--    c) 1003: 24.5 months inactive, notice sent 15 days ago -> grace period, neither
--    d) 1004: 24.5 months inactive, notice sent 31 days ago -> eligible for deletion
--    e) 1005: 25-month-old user notified 40 days ago, signed in yesterday -> NEVER deleted
--    f) 1006: never signed in, created 23.5 months ago, no notice -> notified via created_at
--    g) 1007: 25 months inactive, no notice yet -> notified, NOT deleted before notice
--    h) 1008: notified 40 months ago, signed in 25 months ago -> needs fresh notice, NOT deleted
-- ---------------------------------------------------------------------------------------------
insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  raw_user_meta_data,
  created_at,
  last_sign_in_at
)
values
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'active@example.test',
    '{"birth_year": 2004}',
    '2026-12-04T07:00:00Z'::timestamptz - interval '12 months',
    '2026-12-04T07:00:00Z'::timestamptz - interval '1 month'
  ),
  (
    '00000000-0000-0000-0000-000000001002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'notify-me@example.test',
    '{"birth_year": 2003}',
    '2026-12-04T07:00:00Z'::timestamptz - interval '30 months',
    '2026-12-04T07:00:00Z'::timestamptz - interval '23 months 15 days'
  ),
  (
    '00000000-0000-0000-0000-000000001003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'grace-window@example.test',
    '{"birth_year": 2002}',
    '2026-12-04T07:00:00Z'::timestamptz - interval '30 months',
    '2026-12-04T07:00:00Z'::timestamptz - interval '24 months 15 days'
  ),
  (
    '00000000-0000-0000-0000-000000001004',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'delete-me@example.test',
    '{"birth_year": 2001}',
    '2026-12-04T07:00:00Z'::timestamptz - interval '30 months',
    '2026-12-04T07:00:00Z'::timestamptz - interval '24 months 15 days'
  ),
  (
    '00000000-0000-0000-0000-000000001005',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'returned@example.test',
    '{"birth_year": 2000}',
    '2026-12-04T07:00:00Z'::timestamptz - interval '25 months',
    '2026-12-04T07:00:00Z'::timestamptz - interval '1 day'
  ),
  (
    '00000000-0000-0000-0000-000000001006',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'never-signed-in@example.test',
    '{"birth_year": 2004}',
    '2026-12-04T07:00:00Z'::timestamptz - interval '23 months 15 days',
    null
  ),
  (
    '00000000-0000-0000-0000-000000001007',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'overdue-unnotified@example.test',
    '{"birth_year": 2003}',
    '2026-12-04T07:00:00Z'::timestamptz - interval '26 months',
    '2026-12-04T07:00:00Z'::timestamptz - interval '25 months'
  ),
  (
    '00000000-0000-0000-0000-000000001008',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    're-inactive@example.test',
    '{"birth_year": 2002}',
    '2026-12-04T07:00:00Z'::timestamptz - interval '65 months',
    '2026-12-04T07:00:00Z'::timestamptz - interval '25 months'
  );

update public.profiles
set inactive_notice_sent_at = '2026-12-04T07:00:00Z'::timestamptz - interval '15 days'
where id = '00000000-0000-0000-0000-000000001003';

update public.profiles
set inactive_notice_sent_at = '2026-12-04T07:00:00Z'::timestamptz - interval '31 days'
where id = '00000000-0000-0000-0000-000000001004';

update public.profiles
set inactive_notice_sent_at = '2026-12-04T07:00:00Z'::timestamptz - interval '40 days'
where id = '00000000-0000-0000-0000-000000001005';

update public.profiles
set inactive_notice_sent_at = '2026-12-04T07:00:00Z'::timestamptz - interval '40 months'
where id = '00000000-0000-0000-0000-000000001008';

-- ---------------------------------------------------------------------------------------------
-- 4. Selection logic as service_role
-- ---------------------------------------------------------------------------------------------
set local role service_role;

select is(
  (
    select array_agg(user_id order by user_id)
    from public.inactive_accounts_to_notify('2026-12-04T07:00:00Z'::timestamptz)
    where user_id between '00000000-0000-0000-0000-000000001001'::uuid
                      and '00000000-0000-0000-0000-000000001008'::uuid
  ),
  array[
    '00000000-0000-0000-0000-000000001002'::uuid,
    '00000000-0000-0000-0000-000000001006'::uuid,
    '00000000-0000-0000-0000-000000001007'::uuid,
    '00000000-0000-0000-0000-000000001008'::uuid
  ],
  'inactive_accounts_to_notify returns only 23m+ inactive accounts needing a notice'
);

select is(
  (
    select email
    from public.inactive_accounts_to_notify('2026-12-04T07:00:00Z'::timestamptz)
    where user_id = '00000000-0000-0000-0000-000000001002'
  ),
  'notify-me@example.test',
  'inactive_accounts_to_notify returns user email as text'
);

select is(
  (
    select last_activity_at
    from public.inactive_accounts_to_notify('2026-12-04T07:00:00Z'::timestamptz)
    where user_id = '00000000-0000-0000-0000-000000001006'
  ),
  '2026-12-04T07:00:00Z'::timestamptz - interval '23 months 15 days',
  'inactive_accounts_to_notify falls back to created_at when last_sign_in_at is null'
);

select is(
  (
    select array_agg(user_id order by user_id)
    from public.inactive_accounts_to_delete('2026-12-04T07:00:00Z'::timestamptz)
    where user_id between '00000000-0000-0000-0000-000000001001'::uuid
                      and '00000000-0000-0000-0000-000000001008'::uuid
  ),
  array['00000000-0000-0000-0000-000000001004'::uuid],
  'inactive_accounts_to_delete returns only 24m+ inactive users past the 30-day grace window'
);

select is(
  (
    select count(*)
    from public.inactive_accounts_to_delete('2026-12-04T07:00:00Z'::timestamptz)
    where user_id in (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001002',
      '00000000-0000-0000-0000-000000001003',
      '00000000-0000-0000-0000-000000001005',
      '00000000-0000-0000-0000-000000001007',
      '00000000-0000-0000-0000-000000001008'
    )
  ),
  0::bigint,
  'active, unnotified, in-grace, and recently-returned users are never returned for deletion'
);

-- ---------------------------------------------------------------------------------------------
-- 5. mark_inactive_notice_sent records timestamp and transitions user into the grace window
-- ---------------------------------------------------------------------------------------------
select lives_ok(
  $$select public.mark_inactive_notice_sent(
    '00000000-0000-0000-0000-000000001002'::uuid,
    '2026-12-04T07:00:00Z'::timestamptz
  )$$,
  'service_role can call mark_inactive_notice_sent'
);

select is(
  (
    select count(*)
    from public.inactive_accounts_to_notify('2026-12-04T07:00:00Z'::timestamptz)
    where user_id = '00000000-0000-0000-0000-000000001002'
  ),
  0::bigint,
  'marked user is removed from subsequent inactive_accounts_to_notify calls'
);

select is(
  (
    select count(*)
    from public.inactive_accounts_to_delete('2026-12-04T07:00:00Z'::timestamptz)
    where user_id = '00000000-0000-0000-0000-000000001002'
  ),
  0::bigint,
  'marked user is not deleted before the 30-day grace window elapses'
);

select is(
  (
    select count(*)
    from public.inactive_accounts_to_delete('2027-01-04T07:00:00Z'::timestamptz)
    where user_id = '00000000-0000-0000-0000-000000001002'
  ),
  1::bigint,
  'marked user becomes eligible for deletion after 30 days and 24 months of inactivity'
);

reset role;

select is(
  (
    select inactive_notice_sent_at
    from public.profiles
    where id = '00000000-0000-0000-0000-000000001002'
  ),
  '2026-12-04T07:00:00Z'::timestamptz,
  'mark_inactive_notice_sent persisted the exact timestamp on public.profiles'
);

-- ---------------------------------------------------------------------------------------------
-- 6. Authenticated users cannot tamper with inactive_notice_sent_at on their own profile
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000001001", "role": "authenticated"}';

select lives_ok(
  $$update public.profiles set display_name = 'Usuario Activo'
    where id = '00000000-0000-0000-0000-000000001001'$$,
  'authenticated can still update own display_name'
);

select throws_ok(
  $$update public.profiles set inactive_notice_sent_at = now()
    where id = '00000000-0000-0000-0000-000000001001'$$,
  '42501',
  null,
  'authenticated cannot set inactive_notice_sent_at on own profile'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000001003", "role": "authenticated"}';

select throws_ok(
  $$update public.profiles set inactive_notice_sent_at = null
    where id = '00000000-0000-0000-0000-000000001003'$$,
  '42501',
  null,
  'authenticated cannot clear inactive_notice_sent_at on own profile'
);

reset role;

select is(
  (
    select inactive_notice_sent_at
    from public.profiles
    where id = '00000000-0000-0000-0000-000000001003'
  ),
  '2026-12-04T07:00:00Z'::timestamptz - interval '15 days',
  'inactive_notice_sent_at remains intact after rejected authenticated update'
);

-- ---------------------------------------------------------------------------------------------
-- 7. Deleting an eligible user from auth.users cascades cleanly across every user table
-- ---------------------------------------------------------------------------------------------
insert into public.consents (id, user_id, privacy_version, terms_version, marketing_opt_in)
values (
  '00000000-0000-0000-0000-0000000c1004',
  '00000000-0000-0000-0000-000000001004',
  'v1',
  'v1',
  true
);

insert into public.saved_items (user_id, kind, ref)
values ('00000000-0000-0000-0000-000000001004', 'posting', 'inactive-item');

insert into public.applications (user_id, firm)
values ('00000000-0000-0000-0000-000000001004', 'Old Firm');

insert into public.alert_subscriptions (user_id, consent_id)
values (
  '00000000-0000-0000-0000-000000001004',
  '00000000-0000-0000-0000-0000000c1004'
);

delete from auth.users where id = '00000000-0000-0000-0000-000000001004';

select is(
  (
    select count(*)
    from (
      select id as user_id from public.profiles
      union all select user_id from public.consents
      union all select user_id from public.saved_items
      union all select user_id from public.applications
      union all select user_id from public.alert_subscriptions
    ) rows
    where rows.user_id = '00000000-0000-0000-0000-000000001004'
  ),
  0::bigint,
  'deleting an inactive auth.users row cascades cleanly to every user table'
);

select * from finish();
rollback;
