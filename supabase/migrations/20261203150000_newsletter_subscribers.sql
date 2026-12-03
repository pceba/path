-- E14: "Path Semanal" newsletter subscribers (double opt-in, GDPR consent record,
-- self-declared industry interests for aggregate-only counts, one-click erasure).
-- Direct table access is revoked from public/anon/authenticated; all web operations
-- go through strictly scoped security definer RPCs so subscriber rows and emails
-- are never exposed to web clients.

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
    check (
      email = lower(btrim(email))
      and char_length(email) between 3 and 254
      and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    ),
  industries text[] not null
    check (
      cardinality(industries) between 1 and 7
      and industries <@ array[
        'consultoria',
        'banca-de-inversion',
        'big-law',
        'private-equity',
        'data-science',
        'inteligencia-artificial',
        'emprendimiento'
      ]::text[]
    ),
  consent_version text not null
    check (char_length(btrim(consent_version)) between 1 and 64),
  consented_at timestamptz not null default now(),
  confirmed_at timestamptz,
  confirm_token uuid not null unique default gen_random_uuid(),
  unsubscribe_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

-- Zero direct table access for web users.
revoke all on table public.newsletter_subscribers from public, anon, authenticated;

-- Subscribe or refresh an unconfirmed subscription (non-enumerating: returns void).
-- Never overwrites a confirmed subscriber's consent record, preferences, or tokens;
-- only refreshes unconfirmed rows (`where confirmed_at is null`) and rotates confirm_token.
-- Restricted to service_role so callers with the public anon key cannot bypass feature flags
-- or server-side rate limiting.
create function public.subscribe_newsletter(
  p_email text,
  p_industries text[],
  p_consent_version text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_industries text[];
  v_consent_version text;
  v_allowed constant text[] := array[
    'consultoria',
    'banca-de-inversion',
    'big-law',
    'private-equity',
    'data-science',
    'inteligencia-artificial',
    'emprendimiento'
  ]::text[];
begin
  v_email := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  if v_email = ''
     or pg_catalog.char_length(v_email) > 254
     or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid email' using errcode = '22023';
  end if;

  if p_industries is null then
    raise exception 'invalid industries' using errcode = '22023';
  end if;

  select coalesce(pg_catalog.array_agg(distinct s), '{}'::text[])
  into v_industries
  from pg_catalog.unnest(p_industries) as t(s);

  if pg_catalog.cardinality(v_industries) < 1
     or pg_catalog.cardinality(v_industries) > 7
     or not (v_industries <@ v_allowed) then
    raise exception 'invalid industries' using errcode = '22023';
  end if;

  v_consent_version := pg_catalog.btrim(coalesce(p_consent_version, ''));
  if pg_catalog.char_length(v_consent_version) < 1
     or pg_catalog.char_length(v_consent_version) > 64 then
    raise exception 'invalid consent version' using errcode = '22023';
  end if;

  insert into public.newsletter_subscribers (
    email,
    industries,
    consent_version,
    consented_at
  )
  values (
    v_email,
    v_industries,
    v_consent_version,
    pg_catalog.now()
  )
  on conflict (email) do update
  set
    industries = excluded.industries,
    consent_version = excluded.consent_version,
    consented_at = pg_catalog.now(),
    confirm_token = pg_catalog.gen_random_uuid()
  where public.newsletter_subscribers.confirmed_at is null;
end;
$$;

-- Confirm double opt-in via unguessable confirm_token.
create function public.confirm_newsletter(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed integer;
begin
  if p_token is null then
    return false;
  end if;

  update public.newsletter_subscribers
  set confirmed_at = coalesce(confirmed_at, pg_catalog.now())
  where confirm_token = p_token;

  get diagnostics changed = row_count;
  return changed > 0;
end;
$$;

-- Full GDPR erasure via unguessable unsubscribe_token.
create function public.unsubscribe_newsletter(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  if p_token is null then
    return false;
  end if;

  delete from public.newsletter_subscribers
  where unsubscribe_token = p_token;

  get diagnostics removed = row_count;
  return removed > 0;
end;
$$;

-- Aggregate-only counts of confirmed subscribers per industry (zero personal data).
-- Restricted to service_role so public callers cannot query small counts before publication.
create function public.newsletter_industry_counts()
returns table (industry text, confirmed_subscribers bigint)
language sql
security definer
stable
set search_path = ''
as $$
  select
    ind as industry,
    pg_catalog.count(*)::bigint as confirmed_subscribers
  from public.newsletter_subscribers s,
       pg_catalog.unnest(s.industries) as ind
  where s.confirmed_at is not null
  group by ind
  order by ind;
$$;

revoke all on function public.subscribe_newsletter(text, text[], text)
  from public, anon, authenticated;
grant execute on function public.subscribe_newsletter(text, text[], text)
  to service_role;

revoke all on function public.confirm_newsletter(uuid) from public;
grant execute on function public.confirm_newsletter(uuid)
  to anon, authenticated, service_role;

revoke all on function public.unsubscribe_newsletter(uuid) from public;
grant execute on function public.unsubscribe_newsletter(uuid)
  to anon, authenticated, service_role;

revoke all on function public.newsletter_industry_counts() from public, anon, authenticated;
grant execute on function public.newsletter_industry_counts() to service_role;
