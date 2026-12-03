-- Spread weekly alert digests over Monday-Friday using a deterministic per-subscription bucket
-- (ISO weekday 1..5), returning nothing on Saturday and Sunday. Keeps the exact return signature
-- and service_role-only grants of public.alert_recipients().

create or replace function public.alert_weekday_bucket(p_id uuid)
returns integer
language sql
immutable
strict
set search_path = ''
as $$
  -- Cast hashtext() to bigint before abs() so INT_MIN (-2147483648) never overflows int4.
  select (pg_catalog.abs(pg_catalog.hashtext(p_id::text)::bigint) % 5)::integer + 1;
$$;

revoke all on function public.alert_weekday_bucket(uuid) from public, anon, authenticated;
grant execute on function public.alert_weekday_bucket(uuid) to service_role;

create or replace function public.alert_recipients()
returns table (
  subscription_id uuid,
  email text,
  industries text[],
  roles text[],
  skills text[],
  locations text[],
  remote text,
  last_sent_at timestamptz,
  unsubscribe_token uuid
)
language sql
security definer
set search_path = ''
as $$
  select s.id, u.email::text, s.industries, s.roles, s.skills, s.locations, s.remote,
         s.last_sent_at, s.unsubscribe_token
  from public.alert_subscriptions s
  join auth.users u on u.id = s.user_id
  where s.active
    and u.email is not null
    and extract(isodow from (pg_catalog.now() at time zone 'UTC'))::integer between 1 and 5
    and public.alert_weekday_bucket(s.id) = extract(isodow from (pg_catalog.now() at time zone 'UTC'))::integer
  order by s.last_sent_at nulls first, s.created_at;
$$;

revoke all on function public.alert_recipients() from public, anon, authenticated;
grant execute on function public.alert_recipients() to service_role;
