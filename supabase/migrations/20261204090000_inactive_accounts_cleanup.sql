-- E26: GDPR 24-month inactive-account retention cleanup with 30-day advance email notice.
-- Adds notice tracking on public.profiles (service_role-managed only) and three service_role-only
-- SECURITY DEFINER functions so the monthly ops job can notify at 23 months and erase at 24 months
-- without ever exposing auth.users to anon or authenticated roles.

alter table public.profiles
  add column if not exists inactive_notice_sent_at timestamptz;

create index if not exists profiles_inactive_notice_sent_at_idx
  on public.profiles (inactive_notice_sent_at)
  where inactive_notice_sent_at is not null;

-- Prevent authenticated users from forging or clearing inactive_notice_sent_at.
-- Keep column-level update grants for user-editable fields (including birth_year so the 16+ check
-- constraint remains directly testable) and add a defense-in-depth trigger.
revoke update on public.profiles from authenticated;
grant update (display_name, degree, target_industries, birth_year, onboarded_at)
  on public.profiles to authenticated;

create or replace function public.protect_inactive_notice_sent_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.inactive_notice_sent_at is distinct from old.inactive_notice_sent_at
     and current_user in ('anon', 'authenticated') then
    raise exception 'inactive_notice_sent_at cannot be modified by end users'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.protect_inactive_notice_sent_at()
  from public, anon, authenticated;

drop trigger if exists profiles_protect_inactive_notice on public.profiles;
create trigger profiles_protect_inactive_notice
  before update on public.profiles
  for each row execute function public.protect_inactive_notice_sent_at();

-- Accounts inactive for at least p_notice_months (default 23) that have not yet received a notice
-- for their current inactivity period. If a user signed in after an earlier notice, that old notice
-- is superseded and a fresh 30-day advance notice is required before deletion.
create or replace function public.inactive_accounts_to_notify(
  p_now timestamptz default pg_catalog.now(),
  p_notice_months integer default 23
)
returns table (
  user_id uuid,
  email text,
  last_activity_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select
    u.id as user_id,
    u.email::text as email,
    coalesce(u.last_sign_in_at, u.created_at, p.created_at) as last_activity_at
  from auth.users u
  join public.profiles p on p.id = u.id
  where p_notice_months > 0
    and u.email is not null
    and pg_catalog.btrim(u.email::text) <> ''
    and coalesce(u.last_sign_in_at, u.created_at, p.created_at)
          <= p_now - pg_catalog.make_interval(months => p_notice_months)
    and (
      p.inactive_notice_sent_at is null
      or (u.last_sign_in_at is not null and u.last_sign_in_at > p.inactive_notice_sent_at)
    )
  order by coalesce(u.last_sign_in_at, u.created_at, p.created_at) asc, u.id asc;
$$;

revoke all on function public.inactive_accounts_to_notify(timestamptz, integer)
  from public, anon, authenticated;
grant execute on function public.inactive_accounts_to_notify(timestamptz, integer)
  to service_role;

-- Record when the 30-day inactivity notice was delivered so the grace period can be enforced.
create or replace function public.mark_inactive_notice_sent(
  p_user_id uuid,
  p_sent_at timestamptz default pg_catalog.now()
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set inactive_notice_sent_at = coalesce(p_sent_at, pg_catalog.now())
  where id = p_user_id;
end;
$$;

revoke all on function public.mark_inactive_notice_sent(uuid, timestamptz)
  from public, anon, authenticated;
grant execute on function public.mark_inactive_notice_sent(uuid, timestamptz)
  to service_role;

-- Accounts eligible for permanent deletion: inactive for at least p_delete_months (default 24),
-- notified at least p_grace_days (default 30) ago, and with no sign-in after the notice was sent.
-- Returns only non-email identifiers (user_id and timestamps) for data minimization.
create or replace function public.inactive_accounts_to_delete(
  p_now timestamptz default pg_catalog.now(),
  p_delete_months integer default 24,
  p_grace_days integer default 30
)
returns table (
  user_id uuid,
  last_activity_at timestamptz,
  notice_sent_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select
    u.id as user_id,
    coalesce(u.last_sign_in_at, u.created_at, p.created_at) as last_activity_at,
    p.inactive_notice_sent_at as notice_sent_at
  from auth.users u
  join public.profiles p on p.id = u.id
  where p_delete_months > 0
    and p_grace_days > 0
    and coalesce(u.last_sign_in_at, u.created_at, p.created_at)
          <= p_now - pg_catalog.make_interval(months => p_delete_months)
    and p.inactive_notice_sent_at is not null
    and p.inactive_notice_sent_at <= p_now - pg_catalog.make_interval(days => p_grace_days)
    and (u.last_sign_in_at is null or u.last_sign_in_at <= p.inactive_notice_sent_at)
  order by coalesce(u.last_sign_in_at, u.created_at, p.created_at) asc, u.id asc;
$$;

revoke all on function public.inactive_accounts_to_delete(timestamptz, integer, integer)
  from public, anon, authenticated;
grant execute on function public.inactive_accounts_to_delete(timestamptz, integer, integer)
  to service_role;
