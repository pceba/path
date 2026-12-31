-- Verify additive B-tree and GIN trigram indexes across practice_profiles, practice_requests,
-- community_questions, submissions, interview_debriefs, community_reports, moderation_actions,
-- and postings, plus EXPLAIN plan checks confirming index / bitmap index scans on seeded data.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- 1. Verify all 9 indexes exist in pg_indexes with exact predicates and column order
-- ---------------------------------------------------------------------------------------------
select is(
  (
    select indexdef
    from pg_indexes
    where schemaname = 'public'
      and tablename = expected.tablename
      and indexname = expected.indexname
  ),
  expected.indexdef,
  expected.indexname || ' exists with exact btree definition'
)
from (
  values
    (
      'practice_profiles',
      'practice_profiles_active_updated_idx',
      'CREATE INDEX practice_profiles_active_updated_idx ON public.practice_profiles USING btree (updated_at DESC) WHERE active'
    ),
    (
      'practice_profiles',
      'practice_profiles_active_industry_updated_idx',
      'CREATE INDEX practice_profiles_active_industry_updated_idx ON public.practice_profiles USING btree (industry_slug, updated_at DESC) WHERE active'
    ),
    (
      'practice_requests',
      'practice_requests_from_idx',
      'CREATE INDEX practice_requests_from_idx ON public.practice_requests USING btree (from_user_id, created_at DESC)'
    ),
    (
      'community_questions',
      'community_questions_visible_created_idx',
      'CREATE INDEX community_questions_visible_created_idx ON public.community_questions USING btree (created_at DESC) WHERE (status = ''visible''::text)'
    ),
    (
      'submissions',
      'submissions_created_at_idx',
      'CREATE INDEX submissions_created_at_idx ON public.submissions USING btree (created_at DESC)'
    ),
    (
      'interview_debriefs',
      'interview_debriefs_industry_firm_idx',
      'CREATE INDEX interview_debriefs_industry_firm_idx ON public.interview_debriefs USING btree (industry_slug, firm_slug) WHERE (status = ''visible''::text)'
    ),
    (
      'interview_debriefs',
      'interview_debriefs_author_created_idx',
      'CREATE INDEX interview_debriefs_author_created_idx ON public.interview_debriefs USING btree (author_id, created_at)'
    ),
    (
      'community_reports',
      'community_reports_created_at_idx',
      'CREATE INDEX community_reports_created_at_idx ON public.community_reports USING btree (created_at DESC)'
    ),
    (
      'moderation_actions',
      'moderation_actions_created_at_idx',
      'CREATE INDEX moderation_actions_created_at_idx ON public.moderation_actions USING btree (created_at DESC)'
    )
) as expected(tablename, indexname, indexdef);

-- ---------------------------------------------------------------------------------------------
-- 2. Seed enough rows across all 7 tables so the PostgreSQL planner chooses index plans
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

grant execute on function pg_temp.explain_text(text) to anon, authenticated;

-- Seed 500 declared-adult users for practice_profiles, practice_requests, questions, and debriefs
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(100000 + g), 12, '0'))::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'authenticated',
  'authenticated',
  'idx-user-' || g || '@example.test',
  '{"birth_year": 2001}'::jsonb
from generate_series(1, 500) as g;

update public.profiles
set adult_declared_at = now()
where id in (
  select ('00000000-0000-0000-0000-' || lpad(to_hex(100000 + g), 12, '0'))::uuid
  from generate_series(1, 500) as g
);

-- Seed 500 practice_profiles (mix of active/inactive and industries, realistic bio length)
insert into public.practice_profiles (user_id, industry_slug, practice_kind, availability_slots, bio, active, updated_at)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(100000 + g), 12, '0'))::uuid,
  (array['consultoria', 'banca-de-inversion', 'big-law', 'private-equity', 'data-science', 'inteligencia-artificial', 'emprendimiento'])[1 + (g % 7)],
  (array['caso', 'tecnica', 'fit', 'modelizacion'])[1 + (g % 4)],
  array['mar-tarde', 'jue-tarde'],
  'Perfil de práctica realista para procesos de selección #' || g || ' ' || repeat('preparación de casos ', 10),
  (g % 5 <> 0),
  now() - (g * interval '1 minute')
from generate_series(1, 500) as g;

-- Seed 1000 practice_requests spread across the 500 users
insert into public.practice_requests (from_user_id, to_user_id, message, status, created_at)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(100000 + 1 + (g % 500)), 12, '0'))::uuid,
  ('00000000-0000-0000-0000-' || lpad(to_hex(100000 + 1 + ((g + 1) % 500)), 12, '0'))::uuid,
  'Solicitud de práctica de prueba #' || g,
  (array['pending', 'accepted', 'declined', 'cancelled'])[1 + (g % 4)],
  now() - (g * interval '2 minutes')
from generate_series(1, 1000) as g;

-- Seed 600 community_questions across industries and statuses
insert into public.community_questions (author_id, industry_slug, title, body, status, created_at)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(100000 + 1 + (g % 400)), 12, '0'))::uuid,
  (array['consultoria', 'banca-de-inversion', 'big-law', 'private-equity', 'data-science', 'inteligencia-artificial', 'emprendimiento'])[1 + (g % 7)],
  'Pregunta de prueba número ' || g,
  'Contenido suficientemente largo para cumplir la restricción de veinte caracteres #' || g,
  case when g % 10 = 0 then 'hidden' else 'visible' end,
  now() - (g * interval '3 minutes')
from generate_series(1, 600) as g;

-- Seed 600 submissions (mostly older than 1 hour, plus 5 recent rows)
insert into public.submissions (kind, title, details, status, created_at)
select
  (array['asociacion', 'evento', 'correccion', 'empresa', 'patrocinio'])[1 + (g % 5)],
  'Envío de prueba #' || g,
  'Detalles suficientemente largos para la prueba de índices #' || g,
  (array['pending', 'approved', 'rejected', 'archived'])[1 + (g % 4)],
  case when g <= 5 then now() - (g * interval '5 minutes') else now() - (g * interval '1 hour') end
from generate_series(1, 600) as g;

-- Seed 800 interview_debriefs across firms, industries, and authors
insert into public.interview_debriefs (
  author_id, firm_slug, industry_slug, role_level, process_year, rounds_count, difficulty, summary, status, created_at
)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(100000 + 1 + (g % 400)), 12, '0'))::uuid,
  'firm-' || (1 + (g % 40)),
  (array['consultoria', 'banca-de-inversion', 'big-law', 'private-equity', 'data-science', 'inteligencia-artificial', 'emprendimiento'])[1 + (g % 7)],
  (array['practicas', 'graduado', 'junior'])[1 + (g % 3)],
  2026,
  3,
  4,
  'Resumen de entrevista suficientemente largo para cumplir el check #' || g,
  case when g % 10 = 0 then 'hidden' else 'visible' end,
  now() - (g * interval '4 minutes')
from generate_series(1, 800) as g;

-- Grant moderator role to a seeded user for aal2 admin RLS EXPLAIN checks
insert into public.admin_roles (user_id, role)
values ('00000000-0000-0000-0000-0000000186a2'::uuid, 'moderator');

-- Seed 600 community_reports across statuses, categories, and target types
insert into public.community_reports (reporter_id, target_type, target_id, category, details, status, created_at)
select
  ('00000000-0000-0000-0000-' || lpad(to_hex(100000 + 1 + (g % 400)), 12, '0'))::uuid,
  (array['question', 'answer', 'debrief', 'practice_profile'])[1 + (g % 4)],
  ('00000000-0000-0000-0001-' || lpad(to_hex(g), 12, '0'))::uuid,
  (array['spam', 'harassment', 'misinformation', 'minor_safety', 'illegal', 'other'])[1 + (g % 6)],
  'Detalle de reporte comunitario de prueba suficientemente largo #' || g,
  (array['open', 'resolved', 'dismissed'])[1 + (g % 3)],
  now() - (g * interval '2 minutes')
from generate_series(1, 600) as g;

-- Seed 600 moderation_actions across target types, actions, and reason codes
insert into public.moderation_actions (
  actor_id, target_type, target_id, action, reason_code, statement_of_reasons, created_at
)
select
  '00000000-0000-0000-0000-0000000186a2'::uuid,
  (array['question', 'answer', 'debrief', 'practice_profile', 'user'])[1 + (g % 5)],
  ('00000000-0000-0000-0002-' || lpad(to_hex(g), 12, '0'))::uuid,
  (array['hide', 'remove', 'restore', 'dismiss', 'restrict_user'])[1 + (g % 5)],
  (array['spam', 'harassment', 'misinformation', 'minor_safety', 'illegal', 'off_topic', 'other'])[1 + (g % 7)],
  'Motivación de moderación DSA de prueba suficientemente larga #' || g,
  now() - (g * interval '3 minutes')
from generate_series(1, 600) as g;

analyze public.practice_profiles;
analyze public.practice_requests;
analyze public.community_questions;
analyze public.submissions;
analyze public.interview_debriefs;
analyze public.community_reports;
analyze public.moderation_actions;

-- ---------------------------------------------------------------------------------------------
-- 3. EXPLAIN plan checks (privileged/RPC query shapes)
-- ---------------------------------------------------------------------------------------------
-- 3a. submissions hourly rate-limit count (submit_public_submission)
select matches(
  pg_temp.explain_text($$
    select count(*)
    from public.submissions
    where created_at >= now() - interval '1 hour'
  $$),
  '(Index Scan|Index Only Scan|Bitmap Index Scan).*submissions_created_at_idx',
  'submissions hourly rate-limit count uses an index scan on submissions_created_at_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select count(*)
    from public.submissions
    where created_at >= now() - interval '1 hour'
  $$),
  'Seq Scan',
  'submissions hourly rate-limit count avoids Seq Scan'
);

-- 3b. submissions newest-100 admin query
select matches(
  pg_temp.explain_text($$
    select id, kind, title, status, created_at
    from public.submissions
    order by created_at desc
    limit 100
  $$),
  '(Index Scan|Index Only Scan).*submissions_created_at_idx',
  'submissions newest-100 admin query uses submissions_created_at_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, kind, title, status, created_at
    from public.submissions
    order by created_at desc
    limit 100
  $$),
  'Seq Scan',
  'submissions newest-100 admin query avoids Seq Scan'
);

-- 3c. community_questions unfiltered visible feed
select matches(
  pg_temp.explain_text($$
    select id, industry_slug, title, body, created_at
    from public.community_questions
    where status = 'visible'
    order by created_at desc
    limit 50
  $$),
  '(Index Scan|Index Only Scan).*community_questions_visible_created_idx',
  'community_questions unfiltered visible feed uses community_questions_visible_created_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, industry_slug, title, body, created_at
    from public.community_questions
    where status = 'visible'
    order by created_at desc
    limit 50
  $$),
  'Seq Scan',
  'community_questions unfiltered visible feed avoids Seq Scan'
);

-- 3d. practice_profiles unfiltered active directory
select matches(
  pg_temp.explain_text($$
    select user_id, industry_slug, practice_kind, availability_slots, bio, updated_at
    from public.practice_profiles
    where active = true
    order by updated_at desc
    limit 50
  $$),
  '(Index Scan|Index Only Scan).*practice_profiles_active_updated_idx',
  'practice_profiles unfiltered active directory uses practice_profiles_active_updated_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select user_id, industry_slug, practice_kind, availability_slots, bio, updated_at
    from public.practice_profiles
    where active = true
    order by updated_at desc
    limit 50
  $$),
  'Seq Scan',
  'practice_profiles unfiltered active directory avoids Seq Scan'
);

-- 3e. practice_profiles industry-filtered active directory
select matches(
  pg_temp.explain_text($$
    select user_id, industry_slug, practice_kind, availability_slots, bio, updated_at
    from public.practice_profiles
    where active = true
      and industry_slug = 'consultoria'
    order by updated_at desc
    limit 50
  $$),
  '(Index Scan|Index Only Scan).*practice_profiles_active_industry_updated_idx',
  'practice_profiles industry-filtered directory uses practice_profiles_active_industry_updated_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select user_id, industry_slug, practice_kind, availability_slots, bio, updated_at
    from public.practice_profiles
    where active = true
      and industry_slug = 'consultoria'
    order by updated_at desc
    limit 50
  $$),
  'Seq Scan',
  'practice_profiles industry-filtered directory avoids Seq Scan'
);

-- 3f. interview_debriefs industry-filtered aggregate (published_interview_debriefs RPC)
select matches(
  pg_temp.explain_text($$
    select firm_slug, industry_slug, count(*)
    from public.interview_debriefs
    where status = 'visible'
      and industry_slug = 'consultoria'
    group by firm_slug, industry_slug
    having count(*) >= 3
  $$),
  '(Index Scan|Index Only Scan|Bitmap Index Scan).*interview_debriefs_industry_firm_idx',
  'interview_debriefs industry-filtered aggregate uses interview_debriefs_industry_firm_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select firm_slug, industry_slug, count(*)
    from public.interview_debriefs
    where status = 'visible'
      and industry_slug = 'consultoria'
    group by firm_slug, industry_slug
    having count(*) >= 3
  $$),
  'Seq Scan',
  'interview_debriefs industry-filtered aggregate avoids Seq Scan'
);

-- 3g. interview_debriefs author export query
select matches(
  pg_temp.explain_text($$
    select *
    from public.interview_debriefs
    where author_id = '00000000-0000-0000-0000-0000000186a1'::uuid
    order by created_at asc
  $$),
  '(Index Scan|Index Only Scan|Bitmap Index Scan).*interview_debriefs_author_created_idx',
  'interview_debriefs author export uses interview_debriefs_author_created_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select *
    from public.interview_debriefs
    where author_id = '00000000-0000-0000-0000-0000000186a1'::uuid
    order by created_at asc
  $$),
  'Seq Scan',
  'interview_debriefs author export avoids Seq Scan'
);

-- 3h. community_reports newest-50 admin query
select matches(
  pg_temp.explain_text($$
    select id, target_type, target_id, category, details, status, created_at
    from public.community_reports
    order by created_at desc
    limit 50
  $$),
  '(Index Scan|Index Only Scan).*community_reports_created_at_idx',
  'community_reports newest-50 admin query uses community_reports_created_at_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, target_type, target_id, category, details, status, created_at
    from public.community_reports
    order by created_at desc
    limit 50
  $$),
  'Seq Scan',
  'community_reports newest-50 admin query avoids Seq Scan'
);

-- 3i. moderation_actions newest-40 admin query
select matches(
  pg_temp.explain_text($$
    select id, report_id, target_type, target_id, action, reason_code, statement_of_reasons, created_at
    from public.moderation_actions
    order by created_at desc
    limit 40
  $$),
  '(Index Scan|Index Only Scan).*moderation_actions_created_at_idx',
  'moderation_actions newest-40 admin query uses moderation_actions_created_at_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, report_id, target_type, target_id, action, reason_code, statement_of_reasons, created_at
    from public.moderation_actions
    order by created_at desc
    limit 40
  $$),
  'Seq Scan',
  'moderation_actions newest-40 admin query avoids Seq Scan'
);

-- ---------------------------------------------------------------------------------------------
-- 4. EXPLAIN plan checks under authenticated RLS
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000186a1","role":"authenticated"}',
  true
);

-- 4a. practice_requests participant query under practice_requests_select_participant RLS
select matches(
  pg_temp.explain_text($$
    select id, from_user_id, to_user_id, message, status, created_at, updated_at
    from public.practice_requests
    order by created_at desc
    limit 50
  $$),
  'BitmapOr',
  'practice_requests participant RLS query uses BitmapOr scan'
);

select matches(
  pg_temp.explain_text($$
    select id, from_user_id, to_user_id, message, status, created_at, updated_at
    from public.practice_requests
    order by created_at desc
    limit 50
  $$),
  'practice_requests_from_idx',
  'practice_requests participant RLS query uses practice_requests_from_idx'
);

select matches(
  pg_temp.explain_text($$
    select id, from_user_id, to_user_id, message, status, created_at, updated_at
    from public.practice_requests
    order by created_at desc
    limit 50
  $$),
  'practice_requests_to_idx',
  'practice_requests participant RLS query uses practice_requests_to_idx'
);

select doesnt_match(
  pg_temp.explain_text($$
    select id, from_user_id, to_user_id, message, status, created_at, updated_at
    from public.practice_requests
    order by created_at desc
    limit 50
  $$),
  'Seq Scan',
  'practice_requests participant RLS query avoids Seq Scan'
);

-- 4b. practice_profiles active directory (unfiltered and industry-filtered) under RLS
select matches(
  pg_temp.explain_text($$
    select user_id, industry_slug, practice_kind, availability_slots, bio, updated_at
    from public.practice_profiles
    where active = true
    order by updated_at desc
    limit 50
  $$),
  '(Index Scan|Index Only Scan).*practice_profiles_active_updated_idx',
  'practice_profiles unfiltered directory under RLS uses practice_profiles_active_updated_idx'
);

select matches(
  pg_temp.explain_text($$
    select user_id, industry_slug, practice_kind, availability_slots, bio, updated_at
    from public.practice_profiles
    where active = true
      and industry_slug = 'consultoria'
    order by updated_at desc
    limit 50
  $$),
  '(Index Scan|Index Only Scan).*practice_profiles_active_industry_updated_idx',
  'practice_profiles industry-filtered directory under RLS uses practice_profiles_active_industry_updated_idx'
);

-- 4c. community_questions unfiltered feed under community_questions_select_visible RLS
select matches(
  pg_temp.explain_text($$
    select id, industry_slug, title, body, created_at
    from public.community_questions
    where status = 'visible'
    order by created_at desc
    limit 50
  $$),
  '(Index Scan|Index Only Scan).*community_questions_visible_created_idx',
  'community_questions unfiltered feed under RLS uses community_questions_visible_created_idx'
);

-- 4d. community_reports and moderation_actions admin queries under aal2 moderator RLS
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000186a2","role":"authenticated","aal":"aal2"}',
  true
);

select matches(
  pg_temp.explain_text($$
    select id, target_type, target_id, category, details, status, created_at
    from public.community_reports
    order by created_at desc
    limit 50
  $$),
  '(Index Scan|Index Only Scan).*community_reports_created_at_idx',
  'community_reports newest-50 admin query under aal2 moderator RLS uses community_reports_created_at_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, target_type, target_id, category, details, status, created_at
    from public.community_reports
    order by created_at desc
    limit 50
  $$),
  'Seq Scan',
  'community_reports newest-50 admin query under aal2 moderator RLS avoids Seq Scan'
);

select matches(
  pg_temp.explain_text($$
    select id, report_id, target_type, target_id, action, reason_code, statement_of_reasons, created_at
    from public.moderation_actions
    order by created_at desc
    limit 40
  $$),
  '(Index Scan|Index Only Scan).*moderation_actions_created_at_idx',
  'moderation_actions newest-40 admin query under aal2 moderator RLS uses moderation_actions_created_at_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, report_id, target_type, target_id, action, reason_code, statement_of_reasons, created_at
    from public.moderation_actions
    order by created_at desc
    limit 40
  $$),
  'Seq Scan',
  'moderation_actions newest-40 admin query under aal2 moderator RLS avoids Seq Scan'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- 5. Postings pg_trgm partial GIN index and EXPLAIN plan checks
-- ---------------------------------------------------------------------------------------------
select is(
  (
    select n.nspname::text
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
    where e.extname = 'pg_trgm'
  ),
  'extensions',
  'pg_trgm extension is installed in schema extensions'
);

select is(
  (
    select indexdef
    from pg_indexes
    where schemaname = 'public'
      and tablename = 'postings'
      and indexname = 'postings_active_company_trgm_idx'
  ),
  'CREATE INDEX postings_active_company_trgm_idx ON public.postings USING gin (company gin_trgm_ops) WHERE active',
  'postings_active_company_trgm_idx exists with exact partial gin_trgm_ops definition'
);

insert into public.postings (
  source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at, active
)
select
  'greenhouse',
  'idx-posting-' || g,
  'https://example.test/idx-posting/' || g,
  case
    when g in (101, 202, 303) then 'EY'
    when g in (404, 505) then 'Ernst & Young Spain'
    when g in (606, 707) then 'Santander CIB'
    when g in (808, 909) then 'Banco Santander'
    else 'Employer Firm ' || (g % 500) || ' SL'
  end,
  'Junior Analyst #' || g,
  'Madrid, Spain',
  'Madrid',
  (g % 4 = 0),
  'junior',
  'consulting',
  now() - (g * interval '10 minutes'),
  now() - (g * interval '10 minutes'),
  (g <= 8000)
from generate_series(1, 10000) as g;

select gin_clean_pending_list('public.postings_active_company_trgm_idx');
analyze public.postings;

select matches(
  pg_temp.explain_text($$
    select id, company, title, posted_at, first_seen_at
    from public.postings
    where active = true
      and (company ilike '%Santander CIB%' or company ilike '%Banco Santander%')
    order by posted_at desc nulls last, first_seen_at desc
    limit 20
  $$),
  'Bitmap Index Scan on postings_active_company_trgm_idx',
  'single-company ILIKE postings query uses postings_active_company_trgm_idx'
);

select doesnt_match(
  pg_temp.explain_text($$
    select id, company, title, posted_at, first_seen_at
    from public.postings
    where active = true
      and (company ilike '%Santander CIB%' or company ilike '%Banco Santander%')
    order by posted_at desc nulls last, first_seen_at desc
    limit 20
  $$),
  'Seq Scan',
  'single-company ILIKE postings query avoids Seq Scan'
);

select matches(
  pg_temp.explain_text($$
    select id, company, title, posted_at, first_seen_at
    from public.postings
    where active = true
      and (company = 'EY' or company ilike '%Ernst & Young%')
    order by posted_at desc nulls last, first_seen_at desc
    limit 20
  $$),
  'Bitmap Index Scan on postings_active_company_trgm_idx',
  'single-company eq + ILIKE postings query uses postings_active_company_trgm_idx'
);

select doesnt_match(
  pg_temp.explain_text($$
    select id, company, title, posted_at, first_seen_at
    from public.postings
    where active = true
      and (company = 'EY' or company ilike '%Ernst & Young%')
    order by posted_at desc nulls last, first_seen_at desc
    limit 20
  $$),
  'Seq Scan',
  'single-company eq + ILIKE postings query avoids Seq Scan'
);

set local role anon;

select matches(
  pg_temp.explain_text($$
    select id, company, title, posted_at, first_seen_at
    from public.postings
    where active = true
      and company = 'EY'
    order by posted_at desc nulls last, first_seen_at desc
    limit 20
  $$),
  'Bitmap Index Scan on postings_active_company_trgm_idx',
  'single-company short-name eq postings query under anon RLS uses postings_active_company_trgm_idx'
);

select doesnt_match(
  pg_temp.explain_text($$
    select id, company, title, posted_at, first_seen_at
    from public.postings
    where active = true
      and company = 'EY'
    order by posted_at desc nulls last, first_seen_at desc
    limit 20
  $$),
  'Seq Scan',
  'single-company short-name eq postings query under anon RLS avoids Seq Scan'
);

reset role;

select * from finish();
rollback;
