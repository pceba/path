-- Allow aal2 moderators/owners to enforce moderation actions on interview_debriefs and
-- practice_profiles under PostgreSQL RLS.

-- ---------------------------------------------------------------------------------------------
-- 1. public.interview_debriefs: grant UPDATE and allow aal2 moderators/owners to hide/restore
-- ---------------------------------------------------------------------------------------------
grant update on table public.interview_debriefs to authenticated;

create policy interview_debriefs_update_mod
  on public.interview_debriefs
  for update
  to authenticated
  using (public.is_admin_aal2(array['owner', 'moderator']))
  with check (public.is_admin_aal2(array['owner', 'moderator']));

-- ---------------------------------------------------------------------------------------------
-- 2. public.practice_profiles: allow aal2 moderators/owners to inspect and deactivate/restore
-- ---------------------------------------------------------------------------------------------
create policy practice_profiles_select_mod
  on public.practice_profiles
  for select
  to authenticated
  using (public.is_admin_aal2(array['owner', 'moderator']));

create policy practice_profiles_update_mod
  on public.practice_profiles
  for update
  to authenticated
  using (public.is_admin_aal2(array['owner', 'moderator']))
  with check (public.is_admin_aal2(array['owner', 'moderator']));
