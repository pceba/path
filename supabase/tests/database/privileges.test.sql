-- Who can call what: the exact list of functions the API exposes, and proof that new objects start
-- closed. A migration that opens a function has to add it here, so nothing opens by accident.
-- Run with `npx supabase test db` against the local stack (CI job "supabase-rls").
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- 1. Functions: the full list per role, not a sample
-- ---------------------------------------------------------------------------------------------
select is(
  (
    select array_agg(p.proname::text order by p.proname::text collate "C")
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and has_function_privilege('anon', p.oid, 'execute')
  ),
  array[
    'bump_metric',
    'confirm_newsletter',
    'is_feature_enabled',
    'published_interview_debriefs',
    'submit_public_submission',
    'unsubscribe_alerts',
    'unsubscribe_newsletter'
  ],
  'anon can execute the seven public functions and nothing else'
);

select is(
  (
    select array_agg(p.proname::text order by p.proname::text collate "C")
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and has_function_privilege('authenticated', p.oid, 'execute')
  ),
  array[
    'admin_metrics_summary',
    'bump_metric',
    'confirm_newsletter',
    'delete_my_account',
    'has_admin_role',
    'is_admin_aal2',
    'is_adult_declared',
    'is_eligible_practice_recipient',
    'is_feature_enabled',
    'is_old_enough',
    'published_interview_debriefs',
    'submit_public_submission',
    'unsubscribe_alerts',
    'unsubscribe_newsletter'
  ],
  'authenticated adds the account, the policy checks, the age check and the /admin summary'
);

select is_empty(
  $$select p.oid::regprocedure::text
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and not coalesce(p.proconfig, '{}') && array['search_path=""', 'search_path=']$$,
  'every function in public has a fixed, empty search_path'
);

-- ---------------------------------------------------------------------------------------------
-- 2. Tables and sequences: no leftovers from the default grants
-- ---------------------------------------------------------------------------------------------
select is_empty(
  $$select c.relname, r.role, p.privilege
    from pg_class c
    cross join unnest(array['anon', 'authenticated']) as r(role)
    cross join unnest(array['TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN']) as p(privilege)
    where c.relnamespace = 'public'::regnamespace
      and c.relkind in ('r', 'p', 'v', 'm')
      and has_table_privilege(r.role, c.oid, p.privilege)$$,
  'no API role can truncate, reference, add triggers to or maintain a table'
);

select is_empty(
  $$select c.relname, r.role
    from pg_class c
    cross join unnest(array['anon', 'authenticated']) as r(role)
    where c.relnamespace = 'public'::regnamespace
      and c.relkind = 'S'
      and has_sequence_privilege(r.role, c.oid, 'USAGE, SELECT, UPDATE')$$,
  'no API role can touch a sequence'
);

select ok(
  has_table_privilege(r, 'public.postings', 'SELECT'),
  r || ': still reads postings'
) from unnest(array['anon', 'authenticated']) as x(r);

-- ---------------------------------------------------------------------------------------------
-- 3. New objects start closed (rolled back with the test)
-- ---------------------------------------------------------------------------------------------
create function public.zz_new_function() returns integer language sql as 'select 1';
create table public.zz_new_table (id bigint generated always as identity primary key);

select ok(
  not has_function_privilege(r, 'public.zz_new_function()', 'execute'),
  r || ': a new function is closed by default'
) from unnest(array['anon', 'authenticated']) as x(r);

select ok(
  not has_table_privilege(r, 'public.zz_new_table', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE'),
  r || ': a new table is closed by default'
) from unnest(array['anon', 'authenticated']) as x(r);

-- ---------------------------------------------------------------------------------------------
-- 4. What the revokes must not break: the triggers and the age check still run
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
values (
  '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-000000000000', 'authenticated',
  'authenticated', 'privileges@example.test', '{"birth_year": 2004}'
);
select is(
  (select birth_year::integer from public.profiles where id = '00000000-0000-0000-0000-00000000f001'),
  2004,
  'sign-up still creates the profile'
);

select ok(
  not has_column_privilege('authenticated', 'public.profiles', 'birth_year', 'UPDATE'),
  'authenticated holds no UPDATE privilege on profiles.birth_year'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}',
  true
);
select lives_ok(
  $$update public.profiles set display_name = 'Updated User'$$,
  'a signed-in user can still update editable profile fields'
);
select throws_ok(
  $$update public.profiles set birth_year = 2003$$,
  '42501', null, 'a signed-in user cannot change their birth year'
);
reset role;

select lives_ok(
  $$update public.profiles set birth_year = 2003
    where id = '00000000-0000-0000-0000-00000000f001'$$,
  'superuser can still correct birth_year when needed'
);
select throws_ok(
  $$update public.profiles set birth_year = extract(year from now())::integer - 10
    where id = '00000000-0000-0000-0000-00000000f001'$$,
  '23514', null, 'the age check still stops anyone under 16'
);

set local role service_role;
select lives_ok(
  $$update public.profiles set birth_year = 2002
    where id = '00000000-0000-0000-0000-00000000f001'$$,
  'service_role can still correct birth_year when needed'
);
reset role;

-- Defense-in-depth: even if UPDATE(birth_year) were re-granted, the BEFORE UPDATE trigger blocks it.
grant update (birth_year) on public.profiles to authenticated;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}',
  true
);
select throws_ok(
  $$update public.profiles set birth_year = 2001$$,
  '42501', 'birth_year cannot be modified by end users',
  'trigger blocks birth_year mutation by authenticated even if column grant is restored'
);
reset role;

select * from finish();
rollback;
