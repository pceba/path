-- E21: pgTAP RLS, MFA (aal2), public intake, and append-only audit_log proofs.
-- Run with `npx supabase test db` against the local Supabase stack.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- 1. Fixtures: three users (normal user, owner admin, editor admin)
-- ---------------------------------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-00000000e101', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'normal@example.test', '{"birth_year": 2004}'),
  ('00000000-0000-0000-0000-00000000e102', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'owner@example.test', '{"birth_year": 2001}'),
  ('00000000-0000-0000-0000-00000000e103', '00000000-0000-0000-0000-000000000000', 'authenticated',
   'authenticated', 'editor@example.test', '{"birth_year": 2002}');

insert into public.admin_roles (user_id, role)
values
  ('00000000-0000-0000-0000-00000000e102', 'owner'),
  ('00000000-0000-0000-0000-00000000e103', 'editor');

insert into public.metrics_daily (day, key, count)
values (current_date, 'page:/industrias/consultoria', 42)
on conflict (day, key) do update set count = 42;

-- ---------------------------------------------------------------------------------------------
-- 2. RLS enabled on all new tables
-- ---------------------------------------------------------------------------------------------
select ok(
  (select rowsecurity from pg_tables where schemaname = 'public' and tablename = t),
  t || ': row level security enabled'
) from unnest(array['admin_roles', 'audit_log', 'submissions', 'feature_flags']) as x(t);

-- ---------------------------------------------------------------------------------------------
-- 3. anon: can submit via RPC, cannot read submissions/audit_log/admin_roles, can read flags
-- ---------------------------------------------------------------------------------------------
set local role anon;

select lives_ok(
  $$select public.submit_public_submission(
    'asociacion',
    'Club de Consultoría UAM',
    'Asociación estudiantil con talleres semanales de casos y preparación.',
    'UAM',
    'consultoria',
    'https://example.test/club-uam',
    'club@example.test'
  )$$,
  'anon can create a pending submission via submit_public_submission'
);

select throws_ok(
  $$select 1 from public.submissions$$,
  '42501', null, 'anon cannot read submissions'
);
select throws_ok(
  $$select 1 from public.audit_log$$,
  '42501', null, 'anon cannot read audit_log'
);
select throws_ok(
  $$select 1 from public.admin_roles$$,
  '42501', null, 'anon cannot read admin_roles'
);
select throws_ok(
  $$select * from public.admin_metrics_summary(7)$$,
  '42501', null, 'anon cannot call admin_metrics_summary'
);
select throws_ok(
  $$select public.has_admin_role()$$,
  '42501', null, 'anon cannot call has_admin_role'
);
select ok(
  (select count(*) from public.feature_flags) >= 4,
  'anon can read seeded feature_flags'
);
select throws_ok(
  $$update public.feature_flags set enabled = true where key = 'alerts_send'$$,
  '42501', null, 'anon cannot update feature_flags'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- 4. Normal authenticated user (even with aal2) sees zero rows and cannot mutate
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000e101","role":"authenticated","aal":"aal2"}',
  true
);

select is((select count(*) from public.submissions), 0::bigint, 'normal user sees 0 submissions');
select is((select count(*) from public.audit_log), 0::bigint, 'normal user sees 0 audit_log rows');
select is((select count(*) from public.admin_roles), 0::bigint, 'normal user sees 0 admin_roles');
select is(public.has_admin_role(), false, 'normal user has_admin_role() returns false');
select throws_ok(
  $$select * from public.admin_metrics_summary(7)$$,
  '42501', null, 'normal user cannot call admin_metrics_summary'
);

update public.feature_flags set enabled = true where key = 'alerts_send';
select is(
  (select enabled from public.feature_flags where key = 'alerts_send'),
  false,
  'normal user cannot toggle feature_flags'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- 5. Owner WITHOUT MFA (aal1) is blocked at the database level
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000e102","role":"authenticated","aal":"aal1"}',
  true
);

select is((select count(*) from public.submissions), 0::bigint, 'owner at aal1 sees 0 submissions');
select is((select count(*) from public.audit_log), 0::bigint, 'owner at aal1 sees 0 audit_log rows');
select is(public.has_admin_role(), true, 'owner at aal1 has_admin_role() returns true');
select throws_ok(
  $$select * from public.admin_metrics_summary(7)$$,
  '42501', null, 'owner at aal1 cannot call admin_metrics_summary'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- 6. Editor with aal2 can review submissions (writes audit_log), cannot toggle flags or read audit
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000e103","role":"authenticated","aal":"aal2"}',
  true
);

select is((select count(*) from public.submissions), 1::bigint, 'editor at aal2 sees pending submission');
select is((select count(*) from public.audit_log), 0::bigint, 'editor cannot read audit_log');

update public.submissions
set status = 'approved', review_note = 'Verificado en web oficial', reviewed_by = auth.uid(), reviewed_at = now()
where title = 'Club de Consultoría UAM';

select is(
  (select status from public.submissions where title = 'Club de Consultoría UAM'),
  'approved',
  'editor at aal2 can approve a submission'
);

update public.feature_flags set enabled = true where key = 'alerts_send';
select is(
  (select enabled from public.feature_flags where key = 'alerts_send'),
  false,
  'editor cannot toggle feature_flags'
);

reset role;

-- ---------------------------------------------------------------------------------------------
-- 7. Owner with aal2 can read audit_log, toggle flags (writes audit_log), read metrics,
--    and STILL cannot update or delete audit_log (append-only enforced by trigger + grants)
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000e102","role":"authenticated","aal":"aal2"}',
  true
);

select ok(
  (select count(*) from public.audit_log where target_table = 'submissions' and action = 'submission.approved') = 1,
  'audit_log automatically recorded editor submission approval'
);

update public.feature_flags
set enabled = true, note = 'Activado en prueba', updated_by = auth.uid(), updated_at = now()
where key = 'alerts_send';

select is(
  (select enabled from public.feature_flags where key = 'alerts_send'),
  true,
  'owner at aal2 can toggle feature_flags'
);

select ok(
  (
    select count(*)
    from public.audit_log
    where target_table = 'feature_flags'
      and target_id = 'alerts_send'
      and action = 'flag.update'
  ) = 1,
  'audit_log automatically recorded owner flag toggle'
);

select ok(
  (select count(*) from public.admin_metrics_summary(7) where key = 'page:/industrias/consultoria') = 1,
  'owner at aal2 can read admin_metrics_summary'
);
select is(public.has_admin_role(), true, 'owner at aal2 has_admin_role() returns true');

select throws_ok(
  $$delete from public.audit_log$$,
  '42501', null, 'owner cannot delete from audit_log'
);

reset role;

-- Even postgres/service_role is blocked by the append-only trigger on audit_log.
select throws_ok(
  $$delete from public.audit_log$$,
  '42501', null, 'append-only trigger blocks even privileged deletes on audit_log'
);

select * from finish();
rollback;
