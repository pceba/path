-- E32, E33, E34: pgTAP proofs for 18+ age gates, DSA append-only moderation,
-- peer practice isolation, and >= 3 report aggregation threshold on interview debriefs.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- 1. Fixtures: minor (17), undeclared adult (22), 3 declared adults (22-24), and a moderator
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'minor17@example.test', jsonb_build_object('birth_year', extract(year from now())::integer - 17)),
  ('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'undeclared@example.test', '{"birth_year": 2003}'),
  ('00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'adult1@example.test', '{"birth_year": 2002}'),
  ('00000000-0000-0000-0000-00000000c004', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'adult2@example.test', '{"birth_year": 2001}'),
  ('00000000-0000-0000-0000-00000000c005', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'adult3@example.test', '{"birth_year": 2000}'),
  ('00000000-0000-0000-0000-00000000c006', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'mod@example.test', '{"birth_year": 1999}');

-- Even if a 17-year-old sets adult_declared_at, birth_year check (< 18) still blocks them.
update public.profiles
set adult_declared_at = now()
where id in (
  '00000000-0000-0000-0000-00000000c001',
  '00000000-0000-0000-0000-00000000c003',
  '00000000-0000-0000-0000-00000000c004',
  '00000000-0000-0000-0000-00000000c005'
);

insert into public.admin_roles (user_id, role)
values ('00000000-0000-0000-0000-00000000c006', 'moderator');

-- ---------------------------------------------------------------------------------------------
-- 2. RLS enabled on every new community table
-- ---------------------------------------------------------------------------------------------
select ok(
  (select rowsecurity from pg_tables where schemaname = 'public' and tablename = t),
  t || ': row level security enabled'
) from unnest(array[
  'community_questions',
  'community_answers',
  'community_reports',
  'moderation_actions',
  'practice_profiles',
  'practice_requests',
  'interview_debriefs'
]) as x(t);

-- ---------------------------------------------------------------------------------------------
-- 3. 17-year-old is blocked from posting Q&A, peer practice, and debriefs
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}',
  true
);

select throws_ok(
  $$insert into public.community_questions (author_id, industry_slug, title, body)
    values ('00000000-0000-0000-0000-00000000c001', 'consultoria', 'Pregunta de menor de edad', 'Este texto tiene más de veinte caracteres para probar el gate.')$$,
  '42501', null, '17-year-old cannot post a community question'
);

select throws_ok(
  $$insert into public.practice_profiles (user_id, industry_slug, practice_kind)
    values ('00000000-0000-0000-0000-00000000c001', 'consultoria', 'caso')$$,
  '42501', null, '17-year-old cannot create a peer practice profile'
);

select throws_ok(
  $$insert into public.interview_debriefs (author_id, firm_slug, industry_slug, role_level, process_year, rounds_count, difficulty, summary)
    values ('00000000-0000-0000-0000-00000000c001', 'mckinsey', 'consultoria', 'practicas', 2026, 3, 4, 'Proceso con dos rondas de casos y una entrevista de experiencia.')$$,
  '42501', null, '17-year-old cannot submit an interview debrief'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- 4. Adult WITHOUT explicit adult_declared_at is still blocked from posting
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c002","role":"authenticated"}',
  true
);

select throws_ok(
  $$insert into public.community_questions (author_id, industry_slug, title, body)
    values ('00000000-0000-0000-0000-00000000c002', 'consultoria', 'Adulto sin declarar 18+', 'Este texto tiene más de veinte caracteres para probar el gate.')$$,
  '42501', null, 'undeclared adult cannot post a question'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- 5. Declared adults CAN post Q&A, create practice profiles, and submit debriefs
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);

select lives_ok(
  $$insert into public.community_questions (author_id, industry_slug, title, body)
    values ('00000000-0000-0000-0000-00000000c003', 'consultoria', '¿Cómo preparar el caso escrito?', 'Busco consejos prácticos sobre gestión del tiempo en el caso escrito.')$$,
  'declared 18+ adult can post a community question'
);

select lives_ok(
  $$insert into public.practice_profiles (user_id, industry_slug, practice_kind, availability_slots, bio)
    values ('00000000-0000-0000-0000-00000000c003', 'consultoria', 'caso', array['mar-tarde', 'jue-tarde'], 'Preparando procesos de otoño.')$$,
  'declared 18+ adult can create a peer practice profile'
);

select lives_ok(
  $$insert into public.interview_debriefs (author_id, firm_slug, industry_slug, role_level, process_year, rounds_count, difficulty, summary)
    values ('00000000-0000-0000-0000-00000000c003', 'acme-advisory', 'consultoria', 'graduado', 2026, 3, 4, 'Test online, primera ronda con dos casos y ronda final con socios.')$$,
  'adult 1 submits debrief #1 for acme-advisory'
);

reset role;

-- Adult 2 submits debrief #2 (still below the >= 3 threshold)
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);

select is((select count(*) from public.interview_debriefs), 0::bigint, 'adult 2 cannot read adult 1 individual debrief');

select lives_ok(
  $$insert into public.interview_debriefs (author_id, firm_slug, industry_slug, role_level, process_year, rounds_count, difficulty, summary)
    values ('00000000-0000-0000-0000-00000000c004', 'acme-advisory', 'consultoria', 'graduado', 2026, 4, 5, 'Casos de rentabilidad y market sizing con bastante cálculo mental.')$$,
  'adult 2 submits debrief #2 for acme-advisory'
);

reset role;

-- With only 2 debriefs, anon gets 0 rows from published_interview_debriefs()
set local role anon;
select is(
  (select count(*) from public.published_interview_debriefs('consultoria') where firm_slug = 'acme-advisory'),
  0::bigint,
  'published_interview_debriefs hides firms with fewer than 3 reports'
);
reset role;

-- Adult 3 submits debrief #3 -> crosses the >= 3 publication threshold
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c005","role":"authenticated"}',
  true
);

select lives_ok(
  $$insert into public.interview_debriefs (author_id, firm_slug, industry_slug, role_level, process_year, rounds_count, difficulty, summary)
    values ('00000000-0000-0000-0000-00000000c005', 'acme-advisory', 'consultoria', 'practicas', 2026, 2, 3, 'Entrevista de fit y un caso de entrada a mercado en España.')$$,
  'adult 3 submits debrief #3 for acme-advisory'
);

reset role;

-- Now anon sees the aggregated firm row (report_count = 3, avg_rounds = 3.0, avg_difficulty = 4.0)
set local role anon;
select is(
  (select report_count from public.published_interview_debriefs('consultoria') where firm_slug = 'acme-advisory'),
  3::bigint,
  'published_interview_debriefs publishes firm once 3 reports exist'
);
select is(
  (select count(*) from public.community_questions),
  1::bigint,
  'anon can read visible community questions'
);
reset role;

-- ---------------------------------------------------------------------------------------------
-- 6. DSA moderation_actions requires aal2 moderator and is append-only
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal2"}',
  true
);

select lives_ok(
  $$insert into public.moderation_actions (actor_id, target_type, target_id, action, reason_code, statement_of_reasons)
    values (
      '00000000-0000-0000-0000-00000000c006',
      'question',
      (select id from public.community_questions limit 1),
      'hide',
      'off_topic',
      'Ocultado temporalmente por contenido fuera de ámbito según las normas de comunidad.'
    )$$,
  'moderator at aal2 can record a DSA moderation action with statement of reasons'
);

reset role;

select throws_ok(
  $$delete from public.moderation_actions$$,
  '42501', null, 'append-only trigger blocks deletes on moderation_actions'
);

-- ---------------------------------------------------------------------------------------------
-- 7. Hidden content: gone for visitors and other users, still there for its author and moderators
-- ---------------------------------------------------------------------------------------------
insert into public.community_answers (question_id, author_id, body, status)
select id, '00000000-0000-0000-0000-00000000c004', 'Practica con límite de tiempo desde el primer día.', 'hidden'
from public.community_questions;
update public.community_questions set status = 'hidden';

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is_empty('select id from public.community_questions', 'anon cannot read a hidden question');
select is_empty('select id from public.community_answers', 'anon cannot read a hidden answer');
reset role;

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c005","role":"authenticated"}',
  true
);
select is_empty('select id from public.community_questions', 'another user cannot read a hidden question');
select is_empty('select id from public.community_answers', 'another user cannot read a hidden answer');

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);
select is(
  (select count(*) from public.community_questions), 1::bigint,
  'the author still reads their own hidden question'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal2"}',
  true
);
select is(
  (select count(*) from public.community_questions), 1::bigint,
  'a moderator at aal2 reads hidden questions'
);
select is(
  (select count(*) from public.community_answers), 1::bigint,
  'a moderator at aal2 reads hidden answers'
);
reset role;

-- Authors cannot restore or edit their own hidden posts
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);
update public.community_questions
set status = 'visible', body = 'Intento de restaurar una pregunta oculta por moderación.'
where author_id = '00000000-0000-0000-0000-00000000c003';
select is(
  (select status from public.community_questions where author_id = '00000000-0000-0000-0000-00000000c003'),
  'hidden',
  'author cannot restore a hidden question back to visible'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
update public.community_answers
set status = 'visible'
where author_id = '00000000-0000-0000-0000-00000000c004';
select is(
  (select status from public.community_answers where author_id = '00000000-0000-0000-0000-00000000c004'),
  'hidden',
  'author cannot restore a hidden answer back to visible'
);

-- Moderator at aal2 can mark both question and answer as removed
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal2"}',
  true
);
select lives_ok(
  $$update public.community_questions set status = 'removed'$$,
  'moderator at aal2 can remove a question'
);
select lives_ok(
  $$update public.community_answers set status = 'removed'$$,
  'moderator at aal2 can remove an answer'
);

-- Authors cannot restore removed posts either
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);
update public.community_questions
set status = 'visible'
where author_id = '00000000-0000-0000-0000-00000000c003';
select is(
  (select status from public.community_questions where author_id = '00000000-0000-0000-0000-00000000c003'),
  'removed',
  'author cannot restore a removed question back to visible'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
update public.community_answers
set status = 'visible'
where author_id = '00000000-0000-0000-0000-00000000c004';
select is(
  (select status from public.community_answers where author_id = '00000000-0000-0000-0000-00000000c004'),
  'removed',
  'author cannot restore a removed answer back to visible'
);

-- Moderator without aal2 cannot restore a removed post
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal1"}',
  true
);
update public.community_questions set status = 'visible';
reset role;
select is(
  (select status from public.community_questions where author_id = '00000000-0000-0000-0000-00000000c003'),
  'removed',
  'moderator without aal2 cannot restore a removed question'
);

-- Moderator at aal2 CAN restore both question and answer to visible
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal2"}',
  true
);
select lives_ok(
  $$update public.community_questions set status = 'visible'$$,
  'moderator at aal2 can restore a question to visible'
);
select lives_ok(
  $$update public.community_answers set status = 'visible'$$,
  'moderator at aal2 can restore an answer to visible'
);
select is(
  (select status from public.community_questions where author_id = '00000000-0000-0000-0000-00000000c003'),
  'visible',
  'restored question has status visible'
);
select is(
  (select status from public.community_answers where author_id = '00000000-0000-0000-0000-00000000c004'),
  'visible',
  'restored answer has status visible'
);

-- Authors CAN edit their own visible posts, but BEFORE UPDATE trigger blocks status or author_id changes
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);
select lives_ok(
  $$update public.community_questions
    set title = '¿Cómo preparar el caso escrito en consultoría?'
    where author_id = '00000000-0000-0000-0000-00000000c003'$$,
  'author can edit title of their own visible question'
);
select throws_ok(
  $$update public.community_questions
    set status = 'hidden'
    where author_id = '00000000-0000-0000-0000-00000000c003'$$,
  '42501', null, 'author cannot change status of their own visible question'
);
select throws_ok(
  $$update public.community_questions
    set author_id = '00000000-0000-0000-0000-00000000c004'
    where author_id = '00000000-0000-0000-0000-00000000c003'$$,
  '42501', null, 'author cannot reassign author_id of their own visible question'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select lives_ok(
  $$update public.community_answers
    set body = 'Practica con límite de tiempo y estructura tu respuesta desde el inicio.'
    where author_id = '00000000-0000-0000-0000-00000000c004'$$,
  'author can edit body of their own visible answer'
);
select throws_ok(
  $$update public.community_answers
    set status = 'hidden'
    where author_id = '00000000-0000-0000-0000-00000000c004'$$,
  '42501', null, 'author cannot change status of their own visible answer'
);
select throws_ok(
  $$update public.community_answers
    set author_id = '00000000-0000-0000-0000-00000000c003'
    where author_id = '00000000-0000-0000-0000-00000000c004'$$,
  '42501', null, 'author cannot reassign author_id of their own visible answer'
);
reset role;

-- ---------------------------------------------------------------------------------------------
-- 8. Moderator RLS enforcement on interview_debriefs and practice_profiles
-- ---------------------------------------------------------------------------------------------
-- Non-moderator (even the debrief author) cannot update interview_debriefs or another user's practice profile
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
update public.interview_debriefs
set status = 'hidden'
where author_id = '00000000-0000-0000-0000-00000000c004';
update public.practice_profiles
set active = false
where user_id = '00000000-0000-0000-0000-00000000c003';
reset role;

select is(
  (select status from public.interview_debriefs where author_id = '00000000-0000-0000-0000-00000000c004'),
  'visible',
  'non-moderator cannot update interview_debriefs status'
);
select is(
  (select active from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  true,
  'non-moderator cannot update another user practice_profile'
);

-- Moderator WITHOUT aal2 cannot update interview_debriefs or another user's practice_profile
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal1"}',
  true
);
update public.interview_debriefs
set status = 'hidden'
where author_id = '00000000-0000-0000-0000-00000000c003';
update public.practice_profiles
set active = false
where user_id = '00000000-0000-0000-0000-00000000c003';
reset role;

select is(
  (select status from public.interview_debriefs where author_id = '00000000-0000-0000-0000-00000000c003'),
  'visible',
  'moderator at aal1 cannot update interview_debriefs'
);
select is(
  (select active from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  true,
  'moderator at aal1 cannot update practice_profiles'
);

-- Moderator WITH aal2 CAN hide and restore interview_debriefs, affecting published_interview_debriefs()
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal2"}',
  true
);
update public.interview_debriefs
set status = 'hidden'
where author_id = '00000000-0000-0000-0000-00000000c003';
reset role;

select is(
  (select status from public.interview_debriefs where author_id = '00000000-0000-0000-0000-00000000c003'),
  'hidden',
  'moderator at aal2 can hide an interview debrief'
);

set local role anon;
select is(
  (select count(*) from public.published_interview_debriefs('consultoria') where firm_slug = 'acme-advisory'),
  0::bigint,
  'hiding 1 of 3 debriefs removes the firm from published_interview_debriefs()'
);
reset role;

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal2"}',
  true
);
update public.interview_debriefs
set status = 'visible'
where author_id = '00000000-0000-0000-0000-00000000c003';

-- Moderator WITH aal2 CAN inspect, deactivate, and restore another user's practice_profile
select is(
  (select count(*) from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  1::bigint,
  'moderator at aal2 can read practice_profiles without adult_declared_at'
);
update public.practice_profiles
set active = false
where user_id = '00000000-0000-0000-0000-00000000c003';
select is(
  (select active from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  false,
  'moderator at aal2 can deactivate and still read a practice_profile'
);
update public.practice_profiles
set active = true
where user_id = '00000000-0000-0000-0000-00000000c003';
reset role;

select is(
  (select status from public.interview_debriefs where author_id = '00000000-0000-0000-0000-00000000c003'),
  'visible',
  'moderator at aal2 can restore an interview debrief'
);
select is(
  (select active from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  true,
  'moderator at aal2 can restore a practice_profile'
);
select * from finish();
rollback;
