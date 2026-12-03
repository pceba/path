-- E14: pgTAP security and RPC tests for Path Semanal newsletter subscribers.
-- Run with `npx supabase test db` against the local Supabase stack.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- 1. RLS enabled and zero direct table privileges for anon/authenticated
-- ---------------------------------------------------------------------------------------------
select ok(
  (
    select rowsecurity
    from pg_tables
    where schemaname = 'public' and tablename = 'newsletter_subscribers'
  ),
  'newsletter_subscribers has row level security enabled'
);

select ok(
  not has_table_privilege(
    r,
    'public.newsletter_subscribers',
    'select,insert,update,delete,truncate'
  ),
  r || ': holds no direct table privileges on newsletter_subscribers'
) from unnest(array['anon', 'authenticated']) as x(r);

-- ---------------------------------------------------------------------------------------------
-- 2. anon cannot read/write newsletter_subscribers directly or read aggregate RPC
-- ---------------------------------------------------------------------------------------------
set local role anon;

select throws_ok(
  $$select 1 from public.newsletter_subscribers$$,
  '42501',
  null,
  'anon cannot select from newsletter_subscribers'
);

select throws_ok(
  $$insert into public.newsletter_subscribers (email, industries, consent_version)
    values ('direct@example.test', array['consultoria'], '2026-12-03')$$,
  '42501',
  null,
  'anon cannot insert into newsletter_subscribers'
);

select throws_ok(
  $$update public.newsletter_subscribers set email = 'hacked@example.test'$$,
  '42501',
  null,
  'anon cannot update newsletter_subscribers'
);

select throws_ok(
  $$delete from public.newsletter_subscribers$$,
  '42501',
  null,
  'anon cannot delete from newsletter_subscribers'
);

select throws_ok(
  $$select * from public.newsletter_industry_counts()$$,
  '42501',
  null,
  'anon cannot call newsletter_industry_counts()'
);

select throws_ok(
  $$select public.subscribe_newsletter('anon@example.test', array['consultoria'], '2026-12-03')$$,
  '42501',
  null,
  'anon cannot call subscribe_newsletter()'
);

-- ---------------------------------------------------------------------------------------------
-- 3. authenticated also holds no direct table access, aggregate RPC, or subscribe RPC access
-- ---------------------------------------------------------------------------------------------
reset role;
set local role authenticated;

select throws_ok(
  $$select 1 from public.newsletter_subscribers$$,
  '42501',
  null,
  'authenticated cannot select from newsletter_subscribers'
);

select throws_ok(
  $$select * from public.newsletter_industry_counts()$$,
  '42501',
  null,
  'authenticated cannot call newsletter_industry_counts()'
);

select throws_ok(
  $$select public.subscribe_newsletter('auth@example.test', array['consultoria'], '2026-12-03')$$,
  '42501',
  null,
  'authenticated cannot call subscribe_newsletter()'
);

select is(
  public.confirm_newsletter('00000000-0000-4000-8000-000000000099'::uuid),
  false,
  'authenticated can call confirm_newsletter() with token'
);

select is(
  public.unsubscribe_newsletter('00000000-0000-4000-8000-000000000099'::uuid),
  false,
  'authenticated can call unsubscribe_newsletter() with token'
);

-- ---------------------------------------------------------------------------------------------
-- 4. subscribe_newsletter validation and non-enumerating insert as service_role
-- ---------------------------------------------------------------------------------------------
reset role;
set local role service_role;

select throws_ok(
  $$select public.subscribe_newsletter('not-an-email', array['consultoria'], '2026-12-03')$$,
  '22023',
  null,
  'subscribe_newsletter rejects invalid email'
);

select throws_ok(
  $$select public.subscribe_newsletter('valid@example.test', '{}'::text[], '2026-12-03')$$,
  '22023',
  null,
  'subscribe_newsletter rejects empty industries'
);

select throws_ok(
  $$select public.subscribe_newsletter('valid@example.test', array['crypto'], '2026-12-03')$$,
  '22023',
  null,
  'subscribe_newsletter rejects unknown industry slug'
);

select throws_ok(
  $$select public.subscribe_newsletter('valid@example.test', array['consultoria'], '')$$,
  '22023',
  null,
  'subscribe_newsletter rejects blank consent_version'
);

select lives_ok(
  $$select public.subscribe_newsletter(
    '  EstudianTe@Example.Test ',
    array['consultoria', 'consultoria', 'big-law'],
    '2026-12-03'
  )$$,
  'subscribe_newsletter accepts valid input and normalizes email/industries'
);

-- Inspect inserted row as postgres
reset role;

select is(
  (select email from public.newsletter_subscribers where email = 'estudiante@example.test'),
  'estudiante@example.test',
  'email is trimmed and lowercased'
);

select is(
  (select confirmed_at is null from public.newsletter_subscribers where email = 'estudiante@example.test'),
  true,
  'new subscriber starts unconfirmed'
);

select is(
  (
    select cardinality(industries) = 2
      and industries @> array['consultoria', 'big-law']::text[]
    from public.newsletter_subscribers
    where email = 'estudiante@example.test'
  ),
  true,
  'duplicate industries are deduplicated'
);

-- Unconfirmed re-subscription rotates confirm_token
do $$
begin
  perform set_config(
    'app.initial_confirm_token',
    (select confirm_token::text from public.newsletter_subscribers where email = 'estudiante@example.test'),
    true
  );
end
$$;

set local role service_role;
select lives_ok(
  $$select public.subscribe_newsletter(
    'estudiante@example.test',
    array['consultoria', 'banca-de-inversion'],
    '2026-12-03'
  )$$,
  're-subscribing before confirmation succeeds as service_role'
);
reset role;

select isnt(
  (select confirm_token from public.newsletter_subscribers where email = 'estudiante@example.test'),
  current_setting('app.initial_confirm_token')::uuid,
  'unconfirmed re-subscription rotates confirm_token'
);

-- Store current tokens in transaction-local GUCs so anon role can read them without pg_temp grants
do $$
begin
  perform set_config(
    'app.confirm_token',
    (select confirm_token::text from public.newsletter_subscribers where email = 'estudiante@example.test'),
    true
  );
  perform set_config(
    'app.unsubscribe_token',
    (select unsubscribe_token::text from public.newsletter_subscribers where email = 'estudiante@example.test'),
    true
  );
end
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. confirm_newsletter, newsletter_industry_counts, and confirmed re-subscription
-- ---------------------------------------------------------------------------------------------
set local role anon;

select is(
  public.confirm_newsletter('00000000-0000-4000-8000-000000000099'::uuid),
  false,
  'confirm_newsletter returns false for unknown token'
);

select is(
  public.confirm_newsletter(current_setting('app.confirm_token')::uuid),
  true,
  'confirm_newsletter returns true for valid token'
);

reset role;

select is(
  (select confirmed_at is not null from public.newsletter_subscribers where email = 'estudiante@example.test'),
  true,
  'confirm_newsletter sets confirmed_at'
);

-- Aggregate counts available only to service_role
set local role service_role;

select is(
  (select confirmed_subscribers from public.newsletter_industry_counts() where industry = 'consultoria'),
  1::bigint,
  'newsletter_industry_counts counts confirmed consultoria subscriber'
);

select is(
  (select confirmed_subscribers from public.newsletter_industry_counts() where industry = 'banca-de-inversion'),
  1::bigint,
  'newsletter_industry_counts counts confirmed banca-de-inversion subscriber'
);

reset role;

-- Re-subscribing after confirmation must never overwrite consent or preferences.
-- Backdate consented_at so a spurious update to now() inside the same transaction is detectable.
update public.newsletter_subscribers
set consented_at = consented_at - interval '1 day'
where email = 'estudiante@example.test';

create temp table _confirmed as
select industries, consent_version, consented_at, confirmed_at, confirm_token
from public.newsletter_subscribers
where email = 'estudiante@example.test';

set local role service_role;
select lives_ok(
  $$select public.subscribe_newsletter(
    'estudiante@example.test',
    array['big-law'],
    '2099-01-01'
  )$$,
  'calling subscribe_newsletter on a confirmed email is a non-enumerating no-op'
);
reset role;

select is(
  (select industries from public.newsletter_subscribers where email = 'estudiante@example.test'),
  (select industries from _confirmed),
  'confirmed subscriber industries are not overwritten on re-subscription'
);

select is(
  (select consent_version from public.newsletter_subscribers where email = 'estudiante@example.test'),
  (select consent_version from _confirmed),
  'confirmed subscriber consent_version is not overwritten on re-subscription'
);

select is(
  (select consented_at from public.newsletter_subscribers where email = 'estudiante@example.test'),
  (select consented_at from _confirmed),
  'confirmed subscriber consented_at is not overwritten on re-subscription'
);

select is(
  (select confirmed_at from public.newsletter_subscribers where email = 'estudiante@example.test'),
  (select confirmed_at from _confirmed),
  'confirmed_at is preserved on re-subscription'
);

select is(
  (select confirm_token from public.newsletter_subscribers where email = 'estudiante@example.test'),
  (select confirm_token from _confirmed),
  'confirm_token is not rotated once confirmed'
);

-- ---------------------------------------------------------------------------------------------
-- 6. unsubscribe_newsletter performs full GDPR erasure
-- ---------------------------------------------------------------------------------------------
set local role anon;

select is(
  public.unsubscribe_newsletter('00000000-0000-4000-8000-000000000099'::uuid),
  false,
  'unsubscribe_newsletter returns false for unknown token'
);

select is(
  public.unsubscribe_newsletter(current_setting('app.unsubscribe_token')::uuid),
  true,
  'unsubscribe_newsletter returns true and deletes matching subscriber'
);

select is(
  public.unsubscribe_newsletter(current_setting('app.unsubscribe_token')::uuid),
  false,
  'unsubscribe_newsletter returns false once already erased'
);

reset role;

select is(
  (select count(*) from public.newsletter_subscribers where email = 'estudiante@example.test'),
  0::bigint,
  'subscriber row is completely erased after unsubscribe'
);

set local role service_role;
select is(
  (select count(*) from public.newsletter_industry_counts()),
  0::bigint,
  'aggregate counts drop to zero after erasure'
);

select * from finish();
rollback;
