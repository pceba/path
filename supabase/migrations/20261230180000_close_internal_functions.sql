-- Close the internal functions to visitors, and keep new objects closed until a migration opens them.
--
-- Supabase's default privileges grant EXECUTE on every new function in `public` to anon and
-- authenticated by name, so the earlier `revoke ... from public` left those grants in place. Nothing
-- leaked (each function checks its caller, and trigger functions cannot run over the API), but a
-- visitor has no reason to reach any of them. The list of what stays open is asserted in
-- supabase/tests/database/privileges.test.sql.

-- ---------------------------------------------------------------------------------------------
-- 1. Community reads: the visitor's policy stops calling the admin check
-- ---------------------------------------------------------------------------------------------
-- One policy served anon and authenticated, so anon needed EXECUTE on is_admin_aal2 to read a visible
-- question. A visitor has no user id and no admin role: "visible" was already all they could see.
drop policy community_questions_select_visible on public.community_questions;

create policy community_questions_select_visible_anon
  on public.community_questions
  for select
  to anon
  using (status = 'visible');

create policy community_questions_select_visible
  on public.community_questions
  for select
  to authenticated
  using (
    status = 'visible'
    or author_id = (select auth.uid())
    or public.is_admin_aal2(array['owner', 'moderator'])
  );

drop policy community_answers_select_visible on public.community_answers;

create policy community_answers_select_visible_anon
  on public.community_answers
  for select
  to anon
  using (status = 'visible');

create policy community_answers_select_visible
  on public.community_answers
  for select
  to authenticated
  using (
    status = 'visible'
    or author_id = (select auth.uid())
    or public.is_admin_aal2(array['owner', 'moderator'])
  );

-- ---------------------------------------------------------------------------------------------
-- 2. Functions
-- ---------------------------------------------------------------------------------------------
-- Trigger functions: the trigger runs them whatever the caller may execute, so nobody needs EXECUTE.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.audit_submissions_update() from public, anon, authenticated;
revoke execute on function public.audit_feature_flags_change() from public, anon, authenticated;
revoke execute on function public.prevent_audit_log_mutation() from public, anon, authenticated;
revoke execute on function public.prevent_moderation_actions_mutation() from public, anon, authenticated;

-- Only the audit triggers call it, as their owner.
revoke execute on function public.current_admin_role() from public, anon, authenticated;

-- Signed-in only: row policies, the /admin page and the check constraint on profiles.birth_year run
-- these as the user.
revoke execute on function public.is_admin_aal2(text[]) from public, anon;
revoke execute on function public.is_adult_declared() from public, anon;
revoke execute on function public.admin_metrics_summary(integer) from public, anon;
revoke execute on function public.is_old_enough(integer) from public, anon;
grant execute on function public.is_old_enough(integer) to authenticated, service_role;

-- The two functions left without a fixed search_path.
alter function public.is_old_enough(integer) set search_path = '';
alter function public.touch_updated_at() set search_path = '';

-- ---------------------------------------------------------------------------------------------
-- 3. Leftover table and sequence grants from the same defaults
-- ---------------------------------------------------------------------------------------------
-- Identity columns take their next value without a grant on the sequence.
revoke all on sequence public.audit_log_id_seq from anon, authenticated;
revoke all on sequence public.moderation_actions_id_seq from anon, authenticated;

-- Postings kept MAINTAIN (vacuum, reindex, lock). Reading is all the site does.
revoke all on table public.postings from anon, authenticated;
grant select on table public.postings to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 4. New objects start closed
-- ---------------------------------------------------------------------------------------------
-- From here on a migration has to grant what the API may use. PUBLIC can only be removed for the whole
-- role, not per schema, so extensions get theirs back: their functions are meant for every role.
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema extensions grant execute on functions to public;

alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
