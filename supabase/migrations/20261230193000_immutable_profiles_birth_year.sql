-- Make public.profiles.birth_year immutable for anon and authenticated roles after sign-up.
-- Previously 20261204090000_inactive_accounts_cleanup.sql granted UPDATE(birth_year) to
-- authenticated so the 16+ check constraint could be exercised directly, which allowed a 16- or
-- 17-year-old user to overwrite birth_year via PostgREST and bypass 18+ age checks.

-- 1. Narrow column-level UPDATE privileges on public.profiles to user-editable fields only.
revoke update on public.profiles from anon, authenticated;
grant update (display_name, degree, target_industries, onboarded_at)
  on public.profiles to authenticated;

-- 2. Defense-in-depth BEFORE UPDATE trigger guard for both inactive_notice_sent_at and birth_year.
-- Keep service_role and superuser updates allowed for administrative corrections and migrations.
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
  if new.birth_year is distinct from old.birth_year
     and current_user in ('anon', 'authenticated') then
    raise exception 'birth_year cannot be modified by end users'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.protect_inactive_notice_sent_at()
  from public, anon, authenticated;
