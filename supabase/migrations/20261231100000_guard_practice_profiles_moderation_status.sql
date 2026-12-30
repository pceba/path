-- Separate moderation status from user availability (`active`) on public.practice_profiles
-- and guard moderation fields (`status`, `user_id`) at the PostgreSQL RLS and trigger layer.
--
-- Previously, moderation hid or removed a practice profile by toggling the user-editable
-- `active` boolean column, allowing owners to restore visibility via PUT /api/community/practice
-- or by deleting and re-inserting their row via PostgREST.

-- ---------------------------------------------------------------------------------------------
-- 1. Add moderation status column and backfill previously moderated profiles
-- ---------------------------------------------------------------------------------------------
alter table public.practice_profiles
  add column status text not null default 'visible'
    check (status in ('visible', 'hidden', 'removed'));

update public.practice_profiles as pp
set status = case latest.action
  when 'remove' then 'removed'
  when 'hide' then 'hidden'
  else 'visible'
end
from (
  select distinct on (target_id)
    target_id,
    action
  from public.moderation_actions
  where target_type = 'practice_profile'
    and action in ('hide', 'remove', 'restore')
  order by target_id, created_at desc, id desc
) as latest
where pp.user_id = latest.target_id
  and latest.action in ('hide', 'remove');

-- ---------------------------------------------------------------------------------------------
-- 2. Tighten SELECT, INSERT, UPDATE, and DELETE owner RLS policies on public.practice_profiles
-- ---------------------------------------------------------------------------------------------
drop policy practice_profiles_select_adults on public.practice_profiles;

create policy practice_profiles_select_adults
  on public.practice_profiles
  for select
  to authenticated
  using (
    public.is_adult_declared()
    and ((active = true and status = 'visible') or user_id = (select auth.uid()))
  );

drop policy practice_profiles_write_own_adult on public.practice_profiles;

create policy practice_profiles_write_own_adult
  on public.practice_profiles
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_adult_declared()
    and status = 'visible'
  );

drop policy practice_profiles_update_own_adult on public.practice_profiles;

create policy practice_profiles_update_own_adult
  on public.practice_profiles
  for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and public.is_adult_declared()
    and status = 'visible'
  )
  with check (
    user_id = (select auth.uid())
    and public.is_adult_declared()
    and status = 'visible'
  );

drop policy practice_profiles_delete_own on public.practice_profiles;

create policy practice_profiles_delete_own
  on public.practice_profiles
  for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    and status = 'visible'
  );

-- ---------------------------------------------------------------------------------------------
-- 3. Defense-in-depth BEFORE UPDATE trigger guarding status and user_id mutations
-- ---------------------------------------------------------------------------------------------
create or replace function public.guard_practice_profile_moderation_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon')
    and (new.status is distinct from old.status or new.user_id is distinct from old.user_id)
  then
    if current_user = 'anon' or not public.is_admin_aal2(array['owner', 'moderator']) then
      raise exception 'only aal2 moderators may modify practice profile moderation status or owner'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_practice_profile_moderation_fields() from public, anon, authenticated;

create trigger practice_profiles_guard_moderation_fields
  before update on public.practice_profiles
  for each row
  execute function public.guard_practice_profile_moderation_fields();
