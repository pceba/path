-- E27: pgTAP security and expiry tests for public.sponsorships.
-- Run with `npx supabase test db` against the local Supabase stack.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- 1. RLS enabled and read-only privilege model for anon / authenticated
-- ---------------------------------------------------------------------------------------------
select ok(
  (
    select rowsecurity
    from pg_tables
    where schemaname = 'public' and tablename = 'sponsorships'
  ),
  'sponsorships has row level security enabled'
);

select ok(
  has_table_privilege(r, 'public.sponsorships', 'select'),
  r || ': holds select on sponsorships (filtered by RLS)'
) from unnest(array['anon', 'authenticated']) as x(r);

select ok(
  not has_table_privilege(r, 'public.sponsorships', 'insert,update,delete,truncate'),
  r || ': holds no write privileges on sponsorships'
) from unnest(array['anon', 'authenticated']) as x(r);

-- ---------------------------------------------------------------------------------------------
-- 2. Seed four placements as service_role (active, expired, future, inactive)
-- ---------------------------------------------------------------------------------------------
set local role service_role;

insert into public.sponsorships
  (id, sponsor, title, summary, href, cta_label, kind, industry_slugs, active, starts_at, expires_at)
values
  (
    'pilot-active',
    'Firma Activa',
    'Programa de prácticas verano',
    'Convocatoria oficial en Madrid.',
    'https://example.test/activo',
    'Ver convocatoria',
    'programa',
    array['consultoria'],
    true,
    now() - interval '2 days',
    now() + interval '10 days'
  ),
  (
    'pilot-expired',
    'Firma Caducada',
    'Evento pasado',
    'Ya cerrado.',
    'https://example.test/caducado',
    'Ver evento',
    'evento',
    array['consultoria'],
    true,
    now() - interval '20 days',
    now() - interval '1 day'
  ),
  (
    'pilot-future',
    'Firma Futura',
    'Reto otoño',
    'Aún no ha comenzado.',
    'https://example.test/futuro',
    'Ver reto',
    'reto',
    array['banca-de-inversion'],
    true,
    now() + interval '5 days',
    now() + interval '30 days'
  ),
  (
    'pilot-inactive',
    'Firma Pausada',
    'Slot desactivado',
    'Pausado manualmente.',
    'https://example.test/pausado',
    'Ver detalle',
    'newsletter',
    array['big-law'],
    false,
    now() - interval '1 day',
    now() + interval '10 days'
  );

-- Check constraints enforce HTTPS, non-inverted window, valid industry, and exact disclosure label.
select throws_ok(
  $$insert into public.sponsorships
    (id, sponsor, title, summary, href, cta_label, kind, industry_slugs, starts_at, expires_at)
    values ('bad-http', 'X', 'T', 'S', 'http://example.test', 'Ver', 'programa', array['consultoria'], now(), now() + interval '1 day')$$,
  '23514',
  null,
  'rejects non-HTTPS href'
);

select throws_ok(
  $$insert into public.sponsorships
    (id, sponsor, title, summary, href, cta_label, kind, industry_slugs, disclosure_label, starts_at, expires_at)
    values ('bad-label', 'X', 'T', 'S', 'https://example.test', 'Ver', 'programa', array['consultoria'], 'Destacado', now(), now() + interval '1 day')$$,
  '23514',
  null,
  'rejects disclosure_label other than Patrocinado'
);

select throws_ok(
  $$insert into public.sponsorships
    (id, sponsor, title, summary, href, cta_label, kind, industry_slugs, starts_at, expires_at)
    values ('bad-window', 'X', 'T', 'S', 'https://example.test', 'Ver', 'programa', array['consultoria'], now() + interval '5 days', now())$$,
  '23514',
  null,
  'rejects expires_at <= starts_at'
);

-- ---------------------------------------------------------------------------------------------
-- 3. anon sees ONLY pilot-active and cannot write
-- ---------------------------------------------------------------------------------------------
reset role;
set local role anon;

select results_eq(
  $$select id from public.sponsorships order by id$$,
  array['pilot-active'],
  'anon reads only active, in-window sponsorships'
);

select throws_ok(
  $$insert into public.sponsorships
    (id, sponsor, title, summary, href, cta_label, kind, industry_slugs, starts_at, expires_at)
    values ('anon-hack', 'X', 'T', 'S', 'https://example.test', 'Ver', 'programa', array['consultoria'], now(), now() + interval '1 day')$$,
  '42501',
  null,
  'anon cannot insert into sponsorships'
);

select throws_ok(
  $$update public.sponsorships set title = 'hacked'$$,
  '42501',
  null,
  'anon cannot update sponsorships'
);

select throws_ok(
  $$delete from public.sponsorships$$,
  '42501',
  null,
  'anon cannot delete sponsorships'
);

-- ---------------------------------------------------------------------------------------------
-- 4. authenticated sees ONLY pilot-active and cannot write
-- ---------------------------------------------------------------------------------------------
reset role;
set local role authenticated;

select results_eq(
  $$select id from public.sponsorships order by id$$,
  array['pilot-active'],
  'authenticated reads only active, in-window sponsorships'
);

select throws_ok(
  $$delete from public.sponsorships$$,
  '42501',
  null,
  'authenticated cannot delete sponsorships'
);

select * from finish();
rollback;
