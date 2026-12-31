-- Verify that all RLS policies in schema `public` wrap `public.is_admin_aal2(...)`,
-- `public.is_adult_declared()`, `auth.uid()`, and `auth.jwt()` in scalar subqueries `(select ...)`,
-- and prove via EXPLAIN (COSTS OFF) that PostgreSQL hoists these helpers into statement-level
-- InitPlan nodes on seeded queries across all affected tables.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- 1. pg_policies catalog guardrail: zero unwrapped helper or auth calls in schema `public`
-- ---------------------------------------------------------------------------------------------
select ok(
  (select count(*) from pg_policies where schemaname = 'public') >= 54,
  'public schema has at least 54 active RLS policies'
);

-- Strip every properly-wrapped scalar subquery `( SELECT [public.](is_admin_aal2(...)|is_adult_declared()|auth.uid()|auth.jwt()) [AS alias] )`
-- from both USING (`qual`) and WITH CHECK (`with_check`), then fail if any bare call remains.
select is(
  (
    with stripped as (
      select
        tablename,
        policyname,
        regexp_replace(
          coalesce(qual, ''),
          '\(\s*SELECT\s+(?:public\.)?(?:is_admin_aal2\([^)]*\)|is_adult_declared\(\)|auth\.uid\(\)|auth\.jwt\(\))(?:\s+AS\s+[a-z_][a-z0-9_]*)?\s*\)',
          '',
          'gi'
        ) as qual_rem,
        regexp_replace(
          coalesce(with_check, ''),
          '\(\s*SELECT\s+(?:public\.)?(?:is_admin_aal2\([^)]*\)|is_adult_declared\(\)|auth\.uid\(\)|auth\.jwt\(\))(?:\s+AS\s+[a-z_][a-z0-9_]*)?\s*\)',
          '',
          'gi'
        ) as check_rem
      from pg_policies
      where schemaname = 'public'
    )
    select coalesce(
      array_agg(tablename || '.' || policyname order by tablename, policyname),
      '{}'::text[]
    )
    from stripped
    where qual_rem ~* '(\y(is_admin_aal2|is_adult_declared)\s*\(|\yauth\.(uid|jwt)\s*\()'
       or check_rem ~* '(\y(is_admin_aal2|is_adult_declared)\s*\(|\yauth\.(uid|jwt)\s*\()'
  ),
  '{}'::text[],
  'zero active RLS policies in public contain unwrapped is_admin_aal2, is_adult_declared, auth.uid(), or auth.jwt() calls'
);

-- Verify all 27 updated policies across the 11 tables exist in pg_policies
select is(
  (
    select count(*)
    from pg_policies p
    join (
      values
        ('admin_roles', 'admin_roles_self_or_owner_select'),
        ('audit_log', 'audit_log_admin_select'),
        ('community_answers', 'community_answers_insert_adult'),
        ('community_answers', 'community_answers_select_visible'),
        ('community_answers', 'community_answers_update_own_or_mod'),
        ('community_questions', 'community_questions_insert_adult'),
        ('community_questions', 'community_questions_select_visible'),
        ('community_questions', 'community_questions_update_own_or_mod'),
        ('community_reports', 'community_reports_mod_select'),
        ('community_reports', 'community_reports_mod_update'),
        ('feature_flags', 'feature_flags_owner_insert'),
        ('feature_flags', 'feature_flags_owner_update'),
        ('interview_debriefs', 'interview_debriefs_insert_adult'),
        ('interview_debriefs', 'interview_debriefs_select_own_or_mod'),
        ('interview_debriefs', 'interview_debriefs_update_mod'),
        ('moderation_actions', 'moderation_actions_mod_insert'),
        ('moderation_actions', 'moderation_actions_mod_select'),
        ('practice_profiles', 'practice_profiles_select_adults'),
        ('practice_profiles', 'practice_profiles_select_mod'),
        ('practice_profiles', 'practice_profiles_update_mod'),
        ('practice_profiles', 'practice_profiles_update_own_adult'),
        ('practice_profiles', 'practice_profiles_write_own_adult'),
        ('practice_requests', 'practice_requests_insert_sender'),
        ('practice_requests', 'practice_requests_select_participant'),
        ('practice_requests', 'practice_requests_update_participant'),
        ('submissions', 'submissions_admin_select'),
        ('submissions', 'submissions_admin_update')
    ) as expected(tablename, policyname)
      on p.tablename = expected.tablename
     and p.policyname = expected.policyname
    where p.schemaname = 'public'
  ),
  27::bigint,
  'all 27 wrapped RLS policies across 11 tables exist in pg_policies'
);

-- ---------------------------------------------------------------------------------------------
-- 2. EXPLAIN helpers (reusing pg_temp.explain_text pattern from query_indexes.test.sql)
-- ---------------------------------------------------------------------------------------------
create function pg_temp.explain_text(p_sql text)
returns text
language plpgsql
as $$
declare
  v_line text;
  v_plan text := '';
begin
  for v_line in execute 'explain (costs off) ' || p_sql loop
    v_plan := v_plan || v_line || E'\n';
  end loop;
  return v_plan;
end;
$$;

create function pg_temp.explain_verbose_text(p_sql text)
returns text
language plpgsql
as $$
declare
  v_line text;
  v_plan text := '';
begin
  for v_line in execute 'explain (costs off, verbose) ' || p_sql loop
    v_plan := v_plan || v_line || E'\n';
  end loop;
  return v_plan;
end;
$$;

grant execute on function pg_temp.explain_text(text) to anon, authenticated;
grant execute on function pg_temp.explain_verbose_text(text) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. Seed representative rows across affected tables
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(300000 + g), 12, '0'))::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'authenticated',
  'authenticated',
  'initplan-user-' || g || '@example.test',
  '{"birth_year": 2001}'::jsonb
from generate_series(1, 25) as g;

update public.profiles
set adult_declared_at = now()
where id in (
  select ('00000000-0000-0000-0000-' || lpad(to_hex(300000 + g), 12, '0'))::uuid
  from generate_series(1, 25) as g
);

insert into public.admin_roles (user_id, role)
values
  (('00000000-0000-0000-0000-' || lpad(to_hex(300001), 12, '0'))::uuid, 'owner'),
  (('00000000-0000-0000-0000-' || lpad(to_hex(300002), 12, '0'))::uuid, 'moderator');

insert into public.practice_profiles (user_id, industry_slug, practice_kind, availability_slots, bio, active, updated_at)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(300000 + g), 12, '0'))::uuid,
  'consultoria',
  'caso',
  array['mar-tarde'],
  'Perfil de práctica para prueba de InitPlan #' || g,
  true,
  now() - (g * interval '1 minute')
from generate_series(1, 25) as g;

insert into public.practice_requests (from_user_id, to_user_id, message, status, created_at)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(300000 + 1 + (g % 20)), 12, '0'))::uuid,
  ('00000000-0000-0000-0000-' || lpad(to_hex(300000 + 1 + ((g + 1) % 20)), 12, '0'))::uuid,
  'Solicitud de práctica InitPlan #' || g,
  'pending',
  now() - (g * interval '1 minute')
from generate_series(1, 25) as g;

insert into public.community_questions (id, author_id, industry_slug, title, body, status, created_at)
select
  ('00000000-0000-0000-0001-' || lpad(to_hex(300000 + g), 12, '0'))::uuid,
  ('00000000-0000-0000-0000-' || lpad(to_hex(300000 + 1 + (g % 20)), 12, '0'))::uuid,
  'consultoria',
  'Pregunta de prueba InitPlan #' || g,
  'Cuerpo suficientemente largo para cumplir la longitud mínima requerida #' || g,
  case when g % 5 = 0 then 'hidden' else 'visible' end,
  now() - (g * interval '1 minute')
from generate_series(1, 25) as g;

insert into public.community_answers (question_id, author_id, body, status, created_at)
select
  ('00000000-0000-0000-0001-' || lpad(to_hex(300001), 12, '0'))::uuid,
  ('00000000-0000-0000-0000-' || lpad(to_hex(300000 + 1 + (g % 20)), 12, '0'))::uuid,
  'Respuesta suficientemente larga para cumplir la longitud mínima #' || g,
  case when g % 5 = 0 then 'hidden' else 'visible' end,
  now() - (g * interval '1 minute')
from generate_series(1, 25) as g;

insert into public.interview_debriefs (
  author_id, firm_slug, industry_slug, role_level, process_year, rounds_count, difficulty, summary, status, created_at
)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(300000 + 1 + (g % 20)), 12, '0'))::uuid,
  'firm-initplan-' || (1 + (g % 5)),
  'consultoria',
  'graduado',
  2026,
  3,
  4,
  'Resumen suficientemente largo para la prueba de InitPlan #' || g,
  'visible',
  now() - (g * interval '1 minute')
from generate_series(1, 25) as g;

insert into public.submissions (kind, title, details, status, created_at)
select
  'asociacion',
  'Envío InitPlan #' || g,
  'Detalles suficientemente largos para la prueba de InitPlan #' || g,
  'pending',
  now() - (g * interval '1 minute')
from generate_series(1, 25) as g;

insert into public.audit_log (actor_id, role, action, target_table, target_id, reason)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(300001), 12, '0'))::uuid,
  'owner',
  'submission.approved',
  'submissions',
  'initplan-' || g,
  'prueba'
from generate_series(1, 25) as g;

insert into public.community_reports (reporter_id, target_type, target_id, category, details, status)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(300003), 12, '0'))::uuid,
  'question',
  ('00000000-0000-0000-0001-' || lpad(to_hex(300001), 12, '0'))::uuid,
  'spam',
  'Reporte suficientemente largo para prueba InitPlan #' || g,
  'open'
from generate_series(1, 25) as g;

insert into public.moderation_actions (actor_id, target_type, target_id, action, reason_code, statement_of_reasons)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(300001), 12, '0'))::uuid,
  'question',
  ('00000000-0000-0000-0001-' || lpad(to_hex(300001), 12, '0'))::uuid,
  'hide',
  'spam',
  'Declaración de motivos suficientemente larga para prueba InitPlan #' || g
from generate_series(1, 25) as g;

analyze public.admin_roles;
analyze public.audit_log;
analyze public.community_answers;
analyze public.community_questions;
analyze public.community_reports;
analyze public.interview_debriefs;
analyze public.moderation_actions;
analyze public.practice_profiles;
analyze public.practice_requests;
analyze public.submissions;

-- ---------------------------------------------------------------------------------------------
-- 4. EXPLAIN (COSTS OFF) InitPlan hoisting checks: signed-in declared adult
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000493e3","role":"authenticated"}',
  true
);

-- 4a. practice_profiles (hoists is_adult_declared, is_admin_aal2, and auth.uid)
select matches(
  pg_temp.explain_text($$
    select user_id, industry_slug, practice_kind, bio
    from public.practice_profiles
    where active = true
    order by updated_at desc
    limit 20
  $$),
  'InitPlan 1[\s\S]*InitPlan 2[\s\S]*InitPlan 3',
  'practice_profiles SELECT hoists is_adult_declared, is_admin_aal2, and auth.uid into InitPlan nodes'
);
select doesnt_match(
  pg_temp.explain_text($$
    select user_id, industry_slug, practice_kind, bio
    from public.practice_profiles
    where active = true
    order by updated_at desc
    limit 20
  $$),
  'is_adult_declared\(\)|is_admin_aal2\(|auth\.uid\(\)',
  'practice_profiles SELECT has no bare per-row helper calls in EXPLAIN (COSTS OFF)'
);
select matches(
  pg_temp.explain_verbose_text($$
    select user_id, industry_slug, practice_kind, bio
    from public.practice_profiles
    where active = true
    order by updated_at desc
    limit 20
  $$),
  'InitPlan[\s\S]*Output:.*is_adult_declared\(\)',
  'practice_profiles VERBOSE plan shows is_adult_declared() inside an InitPlan'
);
select matches(
  pg_temp.explain_verbose_text($$
    select user_id, industry_slug, practice_kind, bio
    from public.practice_profiles
    where active = true
    order by updated_at desc
    limit 20
  $$),
  'InitPlan[\s\S]*Output:.*is_admin_aal2\(',
  'practice_profiles VERBOSE plan shows is_admin_aal2(...) inside an InitPlan'
);

-- 4b. practice_requests (hoists is_adult_declared and auth.uid)
select matches(
  pg_temp.explain_text($$
    select id, from_user_id, to_user_id, status
    from public.practice_requests
    order by created_at desc
    limit 20
  $$),
  'InitPlan',
  'practice_requests SELECT uses InitPlan hoisting'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, from_user_id, to_user_id, status
    from public.practice_requests
    order by created_at desc
    limit 20
  $$),
  'is_adult_declared\(\)|auth\.uid\(\)',
  'practice_requests SELECT has no bare per-row helper calls in EXPLAIN (COSTS OFF)'
);

-- 4c. community_questions (hoists auth.uid and is_admin_aal2)
select matches(
  pg_temp.explain_text($$
    select id, industry_slug, title, status
    from public.community_questions
    order by created_at desc
    limit 20
  $$),
  'InitPlan 1[\s\S]*InitPlan 2',
  'community_questions SELECT hoists auth.uid and is_admin_aal2 into InitPlan nodes'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, industry_slug, title, status
    from public.community_questions
    order by created_at desc
    limit 20
  $$),
  'is_admin_aal2\(|auth\.uid\(\)',
  'community_questions SELECT has no bare per-row helper calls in EXPLAIN (COSTS OFF)'
);

-- 4d. community_answers (hoists auth.uid and is_admin_aal2)
select matches(
  pg_temp.explain_text($$
    select id, question_id, body, status
    from public.community_answers
    where question_id = '00000000-0000-0000-0001-0000000493e1'::uuid
    order by created_at asc
  $$),
  'InitPlan 1[\s\S]*InitPlan 2',
  'community_answers SELECT hoists auth.uid and is_admin_aal2 into InitPlan nodes'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, question_id, body, status
    from public.community_answers
    where question_id = '00000000-0000-0000-0001-0000000493e1'::uuid
    order by created_at asc
  $$),
  'is_admin_aal2\(|auth\.uid\(\)',
  'community_answers SELECT has no bare per-row helper calls in EXPLAIN (COSTS OFF)'
);

-- 4e. interview_debriefs (hoists auth.uid and is_admin_aal2)
select matches(
  pg_temp.explain_text($$
    select id, firm_slug, status
    from public.interview_debriefs
    order by created_at asc
  $$),
  'InitPlan 1[\s\S]*InitPlan 2',
  'interview_debriefs SELECT hoists auth.uid and is_admin_aal2 into InitPlan nodes'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, firm_slug, status
    from public.interview_debriefs
    order by created_at asc
  $$),
  'is_admin_aal2\(|auth\.uid\(\)',
  'interview_debriefs SELECT has no bare per-row helper calls in EXPLAIN (COSTS OFF)'
);

-- ---------------------------------------------------------------------------------------------
-- 5. EXPLAIN (COSTS OFF) InitPlan hoisting checks: owner admin at aal2
-- ---------------------------------------------------------------------------------------------
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000493e1","role":"authenticated","aal":"aal2"}',
  true
);

-- 5a. admin_roles (hoists auth.jwt(), auth.uid(), and is_admin_aal2)
select matches(
  pg_temp.explain_text($$
    select user_id, role
    from public.admin_roles
  $$),
  'InitPlan 1[\s\S]*InitPlan 2[\s\S]*InitPlan 3',
  'admin_roles SELECT hoists auth.jwt(), auth.uid(), and is_admin_aal2 into 3 InitPlan nodes'
);
select doesnt_match(
  pg_temp.explain_text($$
    select user_id, role
    from public.admin_roles
  $$),
  'is_admin_aal2\(|auth\.uid\(\)|auth\.jwt\(\)',
  'admin_roles SELECT has no bare per-row auth or helper calls in EXPLAIN (COSTS OFF)'
);
select matches(
  pg_temp.explain_verbose_text($$
    select user_id, role
    from public.admin_roles
  $$),
  'InitPlan[\s\S]*Output:.*request\.jwt\.claim',
  'admin_roles VERBOSE plan shows auth.jwt() / auth.uid() hoisted into InitPlan'
);

-- 5b. submissions (hoists is_admin_aal2)
select matches(
  pg_temp.explain_text($$
    select id, kind, title, status, created_at
    from public.submissions
    order by created_at desc
    limit 20
  $$),
  'InitPlan',
  'submissions SELECT uses InitPlan hoisting for is_admin_aal2'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, kind, title, status, created_at
    from public.submissions
    order by created_at desc
    limit 20
  $$),
  'is_admin_aal2\(',
  'submissions SELECT has no bare per-row is_admin_aal2 call in EXPLAIN (COSTS OFF)'
);

-- 5c. audit_log (hoists is_admin_aal2)
select matches(
  pg_temp.explain_text($$
    select id, action, target_table, at
    from public.audit_log
    order by at desc
    limit 20
  $$),
  'InitPlan',
  'audit_log SELECT uses InitPlan hoisting for is_admin_aal2'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, action, target_table, at
    from public.audit_log
    order by at desc
    limit 20
  $$),
  'is_admin_aal2\(',
  'audit_log SELECT has no bare per-row is_admin_aal2 call in EXPLAIN (COSTS OFF)'
);

-- 5d. community_reports (hoists is_admin_aal2)
select matches(
  pg_temp.explain_text($$
    select id, target_type, status, created_at
    from public.community_reports
    order by created_at desc
    limit 20
  $$),
  'InitPlan',
  'community_reports SELECT uses InitPlan hoisting for is_admin_aal2'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, target_type, status, created_at
    from public.community_reports
    order by created_at desc
    limit 20
  $$),
  'is_admin_aal2\(',
  'community_reports SELECT has no bare per-row is_admin_aal2 call in EXPLAIN (COSTS OFF)'
);

-- 5e. moderation_actions (hoists is_admin_aal2)
select matches(
  pg_temp.explain_text($$
    select id, target_type, action, created_at
    from public.moderation_actions
    order by created_at desc
    limit 20
  $$),
  'InitPlan',
  'moderation_actions SELECT uses InitPlan hoisting for is_admin_aal2'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, target_type, action, created_at
    from public.moderation_actions
    order by created_at desc
    limit 20
  $$),
  'is_admin_aal2\(',
  'moderation_actions SELECT has no bare per-row is_admin_aal2 call in EXPLAIN (COSTS OFF)'
);

reset role;

select * from finish();
rollback;
