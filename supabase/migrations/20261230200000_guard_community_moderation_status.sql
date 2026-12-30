-- Harden community_questions and community_answers UPDATE policies and guard
-- moderation fields (`status`, `author_id`) with a BEFORE UPDATE trigger.
--
-- Previously, the author branch of `USING` checked only `author_id = auth.uid()`
-- without requiring `status = 'visible'`, allowing an author to update a
-- moderator-hidden or removed post back to `status = 'visible'` via PostgREST.

-- ---------------------------------------------------------------------------------------------
-- 1. Tighten UPDATE RLS policies so authors can only update their own visible posts
-- ---------------------------------------------------------------------------------------------
drop policy community_questions_update_own_or_mod on public.community_questions;

create policy community_questions_update_own_or_mod
  on public.community_questions
  for update
  to authenticated
  using (
    (author_id = (select auth.uid()) and status = 'visible')
    or public.is_admin_aal2(array['owner', 'moderator'])
  )
  with check (
    (author_id = (select auth.uid()) and status = 'visible')
    or public.is_admin_aal2(array['owner', 'moderator'])
  );

drop policy community_answers_update_own_or_mod on public.community_answers;

create policy community_answers_update_own_or_mod
  on public.community_answers
  for update
  to authenticated
  using (
    (author_id = (select auth.uid()) and status = 'visible')
    or public.is_admin_aal2(array['owner', 'moderator'])
  )
  with check (
    (author_id = (select auth.uid()) and status = 'visible')
    or public.is_admin_aal2(array['owner', 'moderator'])
  );

-- ---------------------------------------------------------------------------------------------
-- 2. Defense-in-depth BEFORE UPDATE trigger guarding status and author_id mutations
-- ---------------------------------------------------------------------------------------------
create or replace function public.guard_community_moderation_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon')
    and (new.status is distinct from old.status or new.author_id is distinct from old.author_id)
  then
    if current_user = 'anon' or not public.is_admin_aal2(array['owner', 'moderator']) then
      raise exception 'only aal2 moderators may modify moderation status or author'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_community_moderation_fields() from public, anon, authenticated;

create trigger community_questions_guard_moderation_fields
  before update on public.community_questions
  for each row
  execute function public.guard_community_moderation_fields();

create trigger community_answers_guard_moderation_fields
  before update on public.community_answers
  for each row
  execute function public.guard_community_moderation_fields();
