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
-- 2b. Default flag-OFF enforcement: is_feature_enabled() is fail-closed and blocks inserts
-- ---------------------------------------------------------------------------------------------
select is(public.is_feature_enabled('community_questions'), false, 'community_questions flag defaults to false');
select is(public.is_feature_enabled('peer_practice'), false, 'peer_practice flag defaults to false');
select is(public.is_feature_enabled('interview_debriefs'), false, 'interview_debriefs flag defaults to false');
select is(public.is_feature_enabled('nonexistent_flag_key'), false, 'is_feature_enabled fails closed for unknown keys');
select is(public.is_feature_enabled(null), false, 'is_feature_enabled fails closed for null');

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);

select throws_ok(
  $$insert into public.community_questions (author_id, industry_slug, title, body)
    values ('00000000-0000-0000-0000-00000000c003', 'consultoria', 'Pregunta con flag desactivado', 'Este texto tiene más de veinte caracteres para probar el kill-switch.')$$,
  '42501', null, 'declared adult cannot insert community_questions when community_questions flag is false'
);

select throws_ok(
  $$insert into public.community_reports (reporter_id, target_type, target_id, category, details)
    values ('00000000-0000-0000-0000-00000000c003', 'question', '00000000-0000-0000-0000-00000000d001', 'spam', 'Reporte enviado con todos los flags de comunidad desactivados.')$$,
  '42501', null, 'authenticated user cannot insert community_reports when all community flags are false'
);

select throws_ok(
  $$insert into public.practice_profiles (user_id, industry_slug, practice_kind)
    values ('00000000-0000-0000-0000-00000000c003', 'consultoria', 'caso')$$,
  '42501', null, 'declared adult cannot insert practice_profiles when peer_practice flag is false'
);

select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values ('00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-00000000c004', 'Solicitud con flag desactivado.')$$,
  '42501', null, 'declared adult cannot insert practice_requests when peer_practice flag is false'
);

select throws_ok(
  $$insert into public.interview_debriefs (author_id, firm_slug, industry_slug, role_level, process_year, rounds_count, difficulty, summary)
    values ('00000000-0000-0000-0000-00000000c003', 'acme-advisory', 'consultoria', 'graduado', 2026, 3, 4, 'Proceso con dos rondas de casos y una entrevista de experiencia.')$$,
  '42501', null, 'declared adult cannot insert interview_debriefs when interview_debriefs flag is false'
);

reset role;

-- Enable community feature flags for sections 3-9 (normal operation & age/moderation gates)
update public.feature_flags
set enabled = true
where key in ('community_questions', 'peer_practice', 'interview_debriefs');

select is(public.is_feature_enabled('community_questions'), true, 'community_questions flag enabled for normal operation tests');
select is(public.is_feature_enabled('peer_practice'), true, 'peer_practice flag enabled for normal operation tests');
select is(public.is_feature_enabled('interview_debriefs'), true, 'interview_debriefs flag enabled for normal operation tests');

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
-- 8. practice_requests: column-level UPDATE (status), immutable fields, and valid transitions
-- ---------------------------------------------------------------------------------------------
select ok(
  has_column_privilege('authenticated', 'public.practice_requests', 'status', 'UPDATE'),
  'authenticated holds column-level UPDATE privilege on practice_requests.status'
);

select ok(
  not has_column_privilege('authenticated', 'public.practice_requests', col, 'UPDATE'),
  'authenticated holds no UPDATE privilege on practice_requests.' || col
) from unnest(array['id', 'from_user_id', 'to_user_id', 'message', 'created_at', 'updated_at']) as x(col);

select ok(
  not has_function_privilege(r, 'public.guard_practice_requests_update()', 'execute'),
  r || ': holds no execute privilege on guard_practice_requests_update'
) from unnest(array['anon', 'authenticated']) as x(r);

-- Seed three pending practice requests from adult1 (c003) to adult2 (c004) with backdated updated_at
insert into public.practice_requests (id, from_user_id, to_user_id, message, status, updated_at)
values
  ('00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-00000000c003',
   '00000000-0000-0000-0000-00000000c004', '¿Practicamos un caso de consultoría el martes?',
   'pending', now() - interval '1 day'),
  ('00000000-0000-0000-0000-00000000a002', '00000000-0000-0000-0000-00000000c003',
   '00000000-0000-0000-0000-00000000c004', '¿Hacemos un caso de market sizing el miércoles?',
   'pending', now() - interval '1 day'),
  ('00000000-0000-0000-0000-00000000a003', '00000000-0000-0000-0000-00000000c003',
   '00000000-0000-0000-0000-00000000c004', '¿Practicamos entrevista de fit el jueves?',
   'pending', now() - interval '1 day');

-- Recipient (adult2) cannot alter immutable columns or select invalid target status
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);

select throws_ok(
  $$update public.practice_requests
    set from_user_id = '00000000-0000-0000-0000-00000000c005'
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  '42501', null, 'recipient cannot overwrite from_user_id on practice_requests'
);

select throws_ok(
  $$update public.practice_requests
    set message = 'Mensaje falsificado por el receptor'
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  '42501', null, 'recipient cannot overwrite message on practice_requests'
);

select throws_ok(
  $$update public.practice_requests
    set updated_at = '2020-01-01T00:00:00Z'::timestamptz
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  '42501', null, 'recipient cannot forge updated_at on practice_requests'
);

select throws_ok(
  $$update public.practice_requests
    set status = 'cancelled'
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  '42501', null, 'recipient cannot cancel a practice request'
);

select throws_ok(
  $$update public.practice_requests
    set status = 'pending'
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  '42501', null, 'recipient cannot keep status as pending'
);

-- Sender (adult1) cannot swap roles to self-accept or choose recipient-only statuses
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);

select throws_ok(
  $$update public.practice_requests
    set from_user_id = '00000000-0000-0000-0000-00000000c004',
        to_user_id = '00000000-0000-0000-0000-00000000c003',
        status = 'accepted'
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  '42501', null, 'sender cannot swap roles to self-accept a practice request'
);

select throws_ok(
  $$update public.practice_requests
    set status = 'accepted'
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  '42501', null, 'sender cannot accept their own practice request'
);

select throws_ok(
  $$update public.practice_requests
    set status = 'pending'
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  '42501', null, 'sender cannot reset status to pending'
);

-- Valid transition 1: sender cancels pending request a001
select lives_ok(
  $$update public.practice_requests
    set status = 'cancelled'
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  'sender can cancel a pending practice request'
);

-- Valid transitions 2 & 3: recipient accepts a002 and declines a003
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);

select lives_ok(
  $$update public.practice_requests
    set status = 'accepted'
    where id = '00000000-0000-0000-0000-00000000a002'$$,
  'recipient can accept a pending practice request'
);

select lives_ok(
  $$update public.practice_requests
    set status = 'declined'
    where id = '00000000-0000-0000-0000-00000000a003'$$,
  'recipient can decline a pending practice request'
);

-- Sender cannot reopen a declined request (RLS USING filters non-pending rows out)
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);

update public.practice_requests
set status = 'cancelled'
where id = '00000000-0000-0000-0000-00000000a003';

update public.practice_requests
set status = 'pending'
where id = '00000000-0000-0000-0000-00000000a003';

-- Recipient cannot alter an already accepted request
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);

update public.practice_requests
set status = 'declined'
where id = '00000000-0000-0000-0000-00000000a002';

reset role;

-- Verify final statuses and that updated_at was refreshed by the trigger
select is(
  (select status from public.practice_requests where id = '00000000-0000-0000-0000-00000000a001'),
  'cancelled',
  'a001 persisted status cancelled'
);
select is(
  (select status from public.practice_requests where id = '00000000-0000-0000-0000-00000000a002'),
  'accepted',
  'a002 remained accepted after rejected post-acceptance update'
);
select is(
  (select status from public.practice_requests where id = '00000000-0000-0000-0000-00000000a003'),
  'declined',
  'a003 remained declined after sender attempted to reopen or cancel it'
);
select ok(
  (select updated_at = now() from public.practice_requests where id = '00000000-0000-0000-0000-00000000a002'),
  'valid status transition refreshed updated_at automatically'
);

-- Administrative (postgres) updates bypass the end-user trigger guard
select lives_ok(
  $$update public.practice_requests
    set message = 'Mensaje corregido por administración'
    where id = '00000000-0000-0000-0000-00000000a003'$$,
  'administrative postgres updates bypass the end-user practice_requests guard'
);

-- ---------------------------------------------------------------------------------------------
-- 9. Moderator RLS enforcement on interview_debriefs and practice_profiles
-- ---------------------------------------------------------------------------------------------
select ok(
  not has_function_privilege(r, 'public.guard_practice_profile_moderation_fields()', 'execute'),
  r || ': holds no execute privilege on guard_practice_profile_moderation_fields'
) from unnest(array['anon', 'authenticated']) as x(r);

-- Declared adult cannot insert a practice_profile with a non-visible moderation status
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select throws_ok(
  $$insert into public.practice_profiles (user_id, industry_slug, practice_kind, status)
    values ('00000000-0000-0000-0000-00000000c004', 'consultoria', 'caso', 'hidden')$$,
  '42501', null, 'user cannot insert a practice_profile with status hidden'
);

-- Non-moderator (even the debrief author) cannot update interview_debriefs or another user's practice profile
update public.interview_debriefs
set status = 'hidden'
where author_id = '00000000-0000-0000-0000-00000000c004';
update public.practice_profiles
set status = 'hidden'
where user_id = '00000000-0000-0000-0000-00000000c003';
reset role;

select is(
  (select status from public.interview_debriefs where author_id = '00000000-0000-0000-0000-00000000c004'),
  'visible',
  'non-moderator cannot update interview_debriefs status'
);
select is(
  (select status from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  'visible',
  'non-moderator cannot update another user practice_profile status'
);

-- Owner CAN toggle active and edit bio on their own visible practice_profile,
-- but BEFORE UPDATE trigger blocks status or user_id mutations with 42501
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);
select lives_ok(
  $$update public.practice_profiles
    set active = false, bio = 'Pausado temporalmente.'
    where user_id = '00000000-0000-0000-0000-00000000c003'$$,
  'owner can toggle active on their own visible practice_profile'
);
select lives_ok(
  $$update public.practice_profiles
    set active = true, bio = 'Preparando procesos de otoño.'
    where user_id = '00000000-0000-0000-0000-00000000c003'$$,
  'owner can re-activate their own visible practice_profile'
);
select throws_ok(
  $$update public.practice_profiles
    set status = 'hidden'
    where user_id = '00000000-0000-0000-0000-00000000c003'$$,
  '42501', null, 'owner cannot change status of their own visible practice_profile'
);
select throws_ok(
  $$update public.practice_profiles
    set user_id = '00000000-0000-0000-0000-00000000c004'
    where user_id = '00000000-0000-0000-0000-00000000c003'$$,
  '42501', null, 'owner cannot reassign user_id of their own visible practice_profile'
);
reset role;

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
set status = 'hidden'
where user_id = '00000000-0000-0000-0000-00000000c003';
reset role;

select is(
  (select status from public.interview_debriefs where author_id = '00000000-0000-0000-0000-00000000c003'),
  'visible',
  'moderator at aal1 cannot update interview_debriefs'
);
select is(
  (select status from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  'visible',
  'moderator at aal1 cannot update practice_profiles status'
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

-- Moderator WITH aal2 CAN inspect, hide, remove, and restore another user's practice_profile via status
select is(
  (select count(*) from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  1::bigint,
  'moderator at aal2 can read practice_profiles without adult_declared_at'
);
select lives_ok(
  $$update public.practice_profiles
    set status = 'hidden'
    where user_id = '00000000-0000-0000-0000-00000000c003'$$,
  'moderator at aal2 can hide a practice_profile via status'
);
select is(
  (select status from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  'hidden',
  'moderator at aal2 still reads a hidden practice_profile'
);
select is(
  (select active from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  true,
  'hiding a practice_profile via status preserves user active flag'
);

-- Another declared adult cannot see a hidden practice_profile even when active = true
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select is(
  (select count(*) from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  0::bigint,
  'other declared adults cannot see a hidden practice_profile'
);

-- Owner can still read their own hidden practice_profile, but cannot update, upsert, or delete it
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);
select is(
  (select count(*) from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  1::bigint,
  'owner can still read their own hidden practice_profile'
);
update public.practice_profiles
set active = true, bio = 'restored-marker'
where user_id = '00000000-0000-0000-0000-00000000c003';
select is(
  (select bio from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  'Preparando procesos de otoño.',
  'owner plain UPDATE cannot edit a hidden practice_profile'
);
select throws_ok(
  $$insert into public.practice_profiles (user_id, industry_slug, practice_kind, availability_slots, bio, active)
    values ('00000000-0000-0000-0000-00000000c003', 'consultoria', 'caso', array['lunes-tarde'], 'restored-marker', true)
    on conflict (user_id) do update
      set industry_slug = excluded.industry_slug,
          practice_kind = excluded.practice_kind,
          availability_slots = excluded.availability_slots,
          bio = excluded.bio,
          active = excluded.active$$,
  '42501', null, 'owner upsert (PUT /api/community/practice) raises 42501 on a hidden practice_profile'
);
delete from public.practice_profiles
where user_id = '00000000-0000-0000-0000-00000000c003';
select is(
  (select count(*) from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  1::bigint,
  'owner cannot delete a hidden practice_profile to re-insert it'
);

-- Moderator WITH aal2 can also mark practice_profile as removed, and owner remains blocked
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal2"}',
  true
);
select lives_ok(
  $$update public.practice_profiles
    set status = 'removed'
    where user_id = '00000000-0000-0000-0000-00000000c003'$$,
  'moderator at aal2 can remove a practice_profile via status'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);
select throws_ok(
  $$insert into public.practice_profiles (user_id, industry_slug, practice_kind, availability_slots, bio, active)
    values ('00000000-0000-0000-0000-00000000c003', 'consultoria', 'caso', array['lunes-tarde'], 'restored-marker', true)
    on conflict (user_id) do update
      set bio = excluded.bio, active = excluded.active$$,
  '42501', null, 'owner upsert raises 42501 on a removed practice_profile'
);
delete from public.practice_profiles
where user_id = '00000000-0000-0000-0000-00000000c003';
select is(
  (select count(*) from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  1::bigint,
  'owner cannot delete a removed practice_profile to re-insert it'
);

-- Moderator WITH aal2 CAN restore practice_profile back to visible
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal2"}',
  true
);
select lives_ok(
  $$update public.practice_profiles
    set status = 'visible'
    where user_id = '00000000-0000-0000-0000-00000000c003'$$,
  'moderator at aal2 can restore a practice_profile via status'
);

-- Once restored, another declared adult sees the profile again
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select is(
  (select count(*) from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  1::bigint,
  'other declared adults see the practice_profile again after moderator restores it'
);
reset role;

select is(
  (select status from public.interview_debriefs where author_id = '00000000-0000-0000-0000-00000000c003'),
  'visible',
  'moderator at aal2 can restore an interview debrief'
);
select is(
  (select status from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  'visible',
  'moderator at aal2 restored practice_profile status to visible'
);
select is(
  (select active from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  true,
  'practice_profile active flag stayed true throughout moderation lifecycle'
);

-- ---------------------------------------------------------------------------------------------
-- 10. Kill-switch: disabling feature flags blocks PostgREST reads & writes while preserving
--     GDPR Art. 20 self-export and AAL2 moderator access
-- ---------------------------------------------------------------------------------------------
-- Seed an open report (via authenticated user while flags are ON) and a pending practice_request
-- from c004 to eligible active visible recipient c003
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);
select lives_ok(
  $$insert into public.community_reports (id, reporter_id, target_type, target_id, category, details)
    values (
      '00000000-0000-0000-0000-00000000e001',
      '00000000-0000-0000-0000-00000000c003',
      'question',
      (select id from public.community_questions limit 1),
      'spam',
      'Aviso válido enviado mientras los flags de comunidad están activos.'
    )$$,
  'authenticated user can submit a community_report when community flags are enabled'
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select lives_ok(
  $$insert into public.practice_requests (id, from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000a004',
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c003',
      'Solicitud pendiente antes del kill-switch.'
    )$$,
  'declared adult can insert a practice_request when peer_practice flag is enabled'
);
reset role;

-- Flip all three community feature flags OFF (incident kill-switch)
update public.feature_flags
set enabled = false
where key in ('community_questions', 'peer_practice', 'interview_debriefs');

-- 10a. anon sees zero community rows and zero published debrief aggregates
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is_empty('select id from public.community_questions', 'anon sees 0 community_questions when flag is false');
select is_empty('select id from public.community_answers', 'anon sees 0 community_answers when flag is false');
select is_empty(
  $$select firm_slug from public.published_interview_debriefs('consultoria')$$,
  'anon sees 0 published_interview_debriefs when interview_debriefs flag is false'
);
reset role;

-- 10b. authenticated declared adult (c003) is blocked from public reads & all mutations,
--      but retains GDPR Art. 20 self-export on practice_profiles, practice_requests, interview_debriefs
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);

select is_empty('select id from public.community_questions', 'authenticated user sees 0 community_questions when flag is false');
select is_empty('select id from public.community_answers', 'authenticated user sees 0 community_answers when flag is false');
select is_empty(
  $$select firm_slug from public.published_interview_debriefs('consultoria')$$,
  'authenticated user sees 0 published_interview_debriefs when interview_debriefs flag is false'
);

select throws_ok(
  $$insert into public.community_questions (author_id, industry_slug, title, body)
    values ('00000000-0000-0000-0000-00000000c003', 'consultoria', 'Pregunta bloqueada por kill-switch', 'Este texto tiene más de veinte caracteres para probar el kill-switch.')$$,
  '42501', null, 'kill-switch blocks community_questions insert'
);
select throws_ok(
  $$insert into public.community_answers (question_id, author_id, body)
    values ('00000000-0000-0000-0000-00000000d999', '00000000-0000-0000-0000-00000000c003', 'Respuesta bloqueada por kill-switch.')$$,
  '42501', null, 'kill-switch blocks community_answers insert'
);
select throws_ok(
  $$insert into public.community_reports (reporter_id, target_type, target_id, category, details)
    values ('00000000-0000-0000-0000-00000000c003', 'question', '00000000-0000-0000-0000-00000000d999', 'spam', 'Reporte bloqueado cuando todos los flags están apagados.')$$,
  '42501', null, 'kill-switch blocks community_reports insert'
);
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values ('00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-00000000c004', 'Solicitud bloqueada por kill-switch.')$$,
  '42501', null, 'kill-switch blocks practice_requests insert'
);
select throws_ok(
  $$insert into public.interview_debriefs (author_id, firm_slug, industry_slug, role_level, process_year, rounds_count, difficulty, summary)
    values ('00000000-0000-0000-0000-00000000c003', 'acme-advisory', 'consultoria', 'graduado', 2026, 3, 4, 'Debrief bloqueado cuando el flag interview_debriefs está apagado.')$$,
  '42501', null, 'kill-switch blocks interview_debriefs insert'
);

-- Attempted updates and deletes by owner affect 0 rows while flags are OFF
update public.community_questions
set title = 'Título modificado con flag apagado'
where author_id = '00000000-0000-0000-0000-00000000c003';
delete from public.community_questions
where author_id = '00000000-0000-0000-0000-00000000c003';

update public.practice_profiles
set bio = 'Bio modificada con flag apagado'
where user_id = '00000000-0000-0000-0000-00000000c003';
delete from public.practice_profiles
where user_id = '00000000-0000-0000-0000-00000000c003';

update public.practice_requests
set status = 'accepted'
where id = '00000000-0000-0000-0000-00000000a004';

delete from public.interview_debriefs
where author_id = '00000000-0000-0000-0000-00000000c003';

-- GDPR Art. 20 self-export: c003 still reads their own rows while flags are OFF
select is(
  (select count(*) from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  1::bigint,
  'GDPR export: owner can still read own practice_profile when peer_practice is false'
);
select is(
  (select count(*) from public.practice_requests where id = '00000000-0000-0000-0000-00000000a004'),
  1::bigint,
  'GDPR export: participant can still read own practice_requests when peer_practice is false'
);
select is(
  (select count(*) from public.interview_debriefs),
  1::bigint,
  'GDPR export: author can still read only their own interview_debrief when interview_debriefs is false'
);

-- Another adult (c004) cannot discover c003's practice_profile or insert a new one,
-- and cannot edit/delete their own community_answer while flags are OFF
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select is_empty(
  $$select user_id from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'$$,
  'peer discovery on practice_profiles is blocked when peer_practice is false'
);
select throws_ok(
  $$insert into public.practice_profiles (user_id, industry_slug, practice_kind)
    values ('00000000-0000-0000-0000-00000000c004', 'consultoria', 'caso')$$,
  '42501', null, 'kill-switch blocks practice_profiles insert'
);
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values ('00000000-0000-0000-0000-00000000c004', '00000000-0000-0000-0000-00000000c003', 'Solicitud bloqueada por kill-switch a destinatario elegible.')$$,
  '42501', null, 'kill-switch blocks practice_requests insert to eligible recipient'
);
update public.practice_requests
set status = 'cancelled'
where id = '00000000-0000-0000-0000-00000000a004';
delete from public.practice_requests
where id = '00000000-0000-0000-0000-00000000a004';
update public.community_answers
set body = 'Respuesta modificada con flag apagado.'
where author_id = '00000000-0000-0000-0000-00000000c004';
delete from public.community_answers
where author_id = '00000000-0000-0000-0000-00000000c004';

-- Non-participant (c005) still sees 0 practice_requests
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c005","role":"authenticated"}',
  true
);
select is_empty('select id from public.practice_requests', 'non-participant sees 0 practice_requests when peer_practice is false');
reset role;

-- Verify none of the blocked owner mutations took effect
select is(
  (select title from public.community_questions where author_id = '00000000-0000-0000-0000-00000000c003'),
  '¿Cómo preparar el caso escrito en consultoría?',
  'kill-switch prevented owner update and delete on community_questions'
);
select is(
  (select count(*) from public.community_answers where author_id = '00000000-0000-0000-0000-00000000c004'),
  1::bigint,
  'kill-switch prevented owner delete on community_answers'
);
select is(
  (select bio from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  'Preparando procesos de otoño.',
  'kill-switch prevented owner update and delete on practice_profiles'
);
select is(
  (select status from public.practice_requests where id = '00000000-0000-0000-0000-00000000a004'),
  'pending',
  'kill-switch prevented participant update and delete on practice_requests'
);
select is(
  (select count(*) from public.interview_debriefs where author_id = '00000000-0000-0000-0000-00000000c003'),
  1::bigint,
  'kill-switch prevented author delete on interview_debriefs'
);

-- 10c. AAL2 moderator (c006) retains full read and moderation update access while all flags are OFF
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c006","role":"authenticated","aal":"aal2"}',
  true
);

select is((select count(*) from public.community_questions), 1::bigint, 'moderator at aal2 reads community_questions while flag is false');
select is((select count(*) from public.community_answers), 1::bigint, 'moderator at aal2 reads community_answers while flag is false');
select is((select count(*) from public.community_reports), 1::bigint, 'moderator at aal2 reads community_reports while flags are false');
select is((select count(*) from public.practice_profiles), 1::bigint, 'moderator at aal2 reads practice_profiles while flag is false');
select is((select count(*) from public.interview_debriefs), 3::bigint, 'moderator at aal2 reads interview_debriefs while flag is false');

select lives_ok(
  $$update public.community_questions set status = 'hidden'$$,
  'moderator at aal2 can hide community_questions while flag is false'
);
select lives_ok(
  $$update public.community_answers set status = 'hidden'$$,
  'moderator at aal2 can hide community_answers while flag is false'
);
select lives_ok(
  $$update public.community_reports set status = 'resolved' where id = '00000000-0000-0000-0000-00000000e001'$$,
  'moderator at aal2 can resolve community_reports while flags are false'
);
select lives_ok(
  $$update public.practice_profiles set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000c003'$$,
  'moderator at aal2 can hide practice_profiles while flag is false'
);
select lives_ok(
  $$update public.interview_debriefs set status = 'hidden' where author_id = '00000000-0000-0000-0000-00000000c003'$$,
  'moderator at aal2 can hide interview_debriefs while flag is false'
);
reset role;

select is(
  (select status from public.community_questions where author_id = '00000000-0000-0000-0000-00000000c003'),
  'hidden',
  'moderator hide on community_questions persisted while flag is false'
);
select is(
  (select status from public.community_answers where author_id = '00000000-0000-0000-0000-00000000c004'),
  'hidden',
  'moderator hide on community_answers persisted while flag is false'
);
select is(
  (select status from public.community_reports where id = '00000000-0000-0000-0000-00000000e001'),
  'resolved',
  'moderator resolve on community_reports persisted while flags are false'
);
select is(
  (select status from public.practice_profiles where user_id = '00000000-0000-0000-0000-00000000c003'),
  'hidden',
  'moderator hide on practice_profiles persisted while flag is false'
);
select is(
  (select status from public.interview_debriefs where author_id = '00000000-0000-0000-0000-00000000c003'),
  'hidden',
  'moderator hide on interview_debriefs persisted while flag is false'
);

-- 10d. Enabling any single community flag (e.g. peer_practice) re-enables community_reports insert
update public.feature_flags set enabled = true where key = 'peer_practice';
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}',
  true
);
select lives_ok(
  $$insert into public.community_reports (reporter_id, target_type, target_id, category, details)
    values (
      '00000000-0000-0000-0000-00000000c003',
      'practice_profile',
      '00000000-0000-0000-0000-00000000c004',
      'other',
      'Reporte válido cuando solo peer_practice está habilitado.'
    )$$,
  'authenticated user can submit a community_report when peer_practice is enabled'
);
reset role;

-- ---------------------------------------------------------------------------------------------
-- 11. practice_requests INSERT RLS enforces recipient eligibility (active, visible, 18+ declared)
-- ---------------------------------------------------------------------------------------------
-- Restore c003's practice_profile to visible after section 10c's moderation hide check
update public.practice_profiles
set active = true, status = 'visible'
where user_id = '00000000-0000-0000-0000-00000000c003';

select ok(
  not has_function_privilege('anon', 'public.is_eligible_practice_recipient(uuid)', 'execute'),
  'anon holds no execute privilege on is_eligible_practice_recipient'
);
select ok(
  has_function_privilege('authenticated', 'public.is_eligible_practice_recipient(uuid)', 'execute'),
  'authenticated holds execute privilege on is_eligible_practice_recipient'
);

-- Adult 2 (c004) CAN send a practice request to Adult 1 (c003), who has an active visible 18+ profile
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select lives_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c003',
      '¿Practicamos un caso de rentabilidad esta semana?'
    )$$,
  'declared adult can insert a practice_request to an active, visible, adult-declared recipient'
);

-- Adult 2 CANNOT send a practice request to a non-opted-in declared adult (c005 has no practice_profile)
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c005',
      'Solicitud a adulto sin perfil de práctica.'
    )$$,
  '42501', null, 'cannot insert practice_request to a non-opted-in adult without a practice_profile'
);

-- Adult 2 CANNOT send a practice request to an undeclared adult (c002) or a minor (c001)
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c002',
      'Solicitud a adulto sin declaración 18+.'
    )$$,
  '42501', null, 'cannot insert practice_request to an undeclared adult'
);
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c001',
      'Solicitud a cuenta menor de edad.'
    )$$,
  '42501', null, 'cannot insert practice_request to an underage user'
);
reset role;

-- Even if an underage or undeclared account somehow had an active visible practice_profiles row,
-- is_eligible_practice_recipient still rejects them via the profiles age/declaration join
insert into public.practice_profiles (user_id, industry_slug, practice_kind, active, status)
values
  ('00000000-0000-0000-0000-00000000c001', 'consultoria', 'caso', true, 'visible'),
  ('00000000-0000-0000-0000-00000000c002', 'consultoria', 'caso', true, 'visible');

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c001',
      'Solicitud a menor con perfil sembrado.'
    )$$,
  '42501', null, 'cannot insert practice_request to an underage user even with an active practice_profile'
);
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c002',
      'Solicitud a adulto no declarado con perfil sembrado.'
    )$$,
  '42501', null, 'cannot insert practice_request to an undeclared adult even with an active practice_profile'
);
reset role;

-- Deactivated (active = false) recipient is rejected
update public.practice_profiles
set active = false
where user_id = '00000000-0000-0000-0000-00000000c003';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c003',
      'Solicitud a perfil inactivo.'
    )$$,
  '42501', null, 'cannot insert practice_request to an inactive practice_profile'
);
reset role;

-- Hidden (status = hidden) and removed (status = removed) recipients are rejected even when active = true
update public.practice_profiles
set active = true, status = 'hidden'
where user_id = '00000000-0000-0000-0000-00000000c003';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c003',
      'Solicitud a perfil oculto por moderación.'
    )$$,
  '42501', null, 'cannot insert practice_request to a hidden practice_profile'
);
reset role;

update public.practice_profiles
set active = true, status = 'removed'
where user_id = '00000000-0000-0000-0000-00000000c003';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select throws_ok(
  $$insert into public.practice_requests (from_user_id, to_user_id, message)
    values (
      '00000000-0000-0000-0000-00000000c004',
      '00000000-0000-0000-0000-00000000c003',
      'Solicitud a perfil eliminado por moderación.'
    )$$,
  '42501', null, 'cannot insert practice_request to a removed practice_profile'
);
reset role;

-- ---------------------------------------------------------------------------------------------
-- 11b. Direct RPC calls to is_eligible_practice_recipient require peer_practice flag and 18+
-- ---------------------------------------------------------------------------------------------
update public.practice_profiles
set active = true, status = 'visible'
where user_id = '00000000-0000-0000-0000-00000000c003';

update public.feature_flags set enabled = true where key = 'peer_practice';

-- Minor (c001) receives false even when peer_practice is enabled and target (c003) is eligible
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}',
  true
);
select is(
  public.is_eligible_practice_recipient('00000000-0000-0000-0000-00000000c003'),
  false,
  'minor receives false from direct is_eligible_practice_recipient RPC'
);
reset role;

-- Undeclared adult (c002) receives false even when peer_practice is enabled and target (c003) is eligible
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c002","role":"authenticated"}',
  true
);
select is(
  public.is_eligible_practice_recipient('00000000-0000-0000-0000-00000000c003'),
  false,
  'undeclared adult receives false from direct is_eligible_practice_recipient RPC'
);
reset role;

-- Declared adult (c004) receives false when peer_practice is disabled
update public.feature_flags set enabled = false where key = 'peer_practice';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select is(
  public.is_eligible_practice_recipient('00000000-0000-0000-0000-00000000c003'),
  false,
  'declared adult receives false from direct is_eligible_practice_recipient RPC when peer_practice is false'
);
reset role;

-- Declared adult (c004) receives true when peer_practice is enabled and target (c003) is eligible
update public.feature_flags set enabled = true where key = 'peer_practice';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}',
  true
);
select is(
  public.is_eligible_practice_recipient('00000000-0000-0000-0000-00000000c003'),
  true,
  'declared adult receives true from direct is_eligible_practice_recipient RPC when peer_practice is true'
);
reset role;

select * from finish();
rollback;
