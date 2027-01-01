-- Employer follow and alert matching:
-- 1. Allow `kind = 'company'` in `saved_items` (reuses existing RLS, cascade delete, and uniqueness).
-- 2. Add `include_followed_companies` to `alert_subscriptions` with authenticated column grants.
-- 3. Update `alert_recipients()` to return `followed_companies text[]` aggregated from `saved_items`
--    (`kind = 'company'`) when `include_followed_companies` is true.

alter table public.saved_items drop constraint if exists saved_items_kind_check;
alter table public.saved_items
  add constraint saved_items_kind_check check (kind in ('posting', 'progress', 'company'));

alter table public.alert_subscriptions
  add column include_followed_companies boolean not null default true;

grant insert (include_followed_companies) on public.alert_subscriptions to authenticated;
grant update (include_followed_companies) on public.alert_subscriptions to authenticated;

drop function public.alert_recipients();

create function public.alert_recipients()
returns table (
  subscription_id uuid,
  email text,
  industries text[],
  roles text[],
  skills text[],
  locations text[],
  remote text,
  last_sent_at timestamptz,
  unsubscribe_token uuid,
  followed_companies text[]
)
language sql
security definer
set search_path = ''
as $$
  select s.id,
         u.email::text,
         s.industries,
         s.roles,
         s.skills,
         s.locations,
         s.remote,
         s.last_sent_at,
         s.unsubscribe_token,
         case
           when s.include_followed_companies then coalesce(
             (
               select array_agg(distinct val order by val)
               from public.saved_items si
               cross join lateral (
                 values (nullif(btrim(si.data ->> 'name'), '')), (nullif(btrim(si.ref), ''))
               ) as v(val)
               where si.user_id = s.user_id
                 and si.kind = 'company'
                 and v.val is not null
             ),
             '{}'::text[]
           )
           else '{}'::text[]
         end as followed_companies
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
