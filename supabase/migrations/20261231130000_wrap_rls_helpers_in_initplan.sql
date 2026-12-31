-- Wrap all 27 active RLS policies across 11 tables that call `public.is_admin_aal2(...)`,
-- `public.is_adult_declared()`, or bare `auth.uid()` / `auth.jwt()` inside scalar subqueries
-- `(select ...)` so PostgreSQL hoists each evaluation into a single statement-level InitPlan
-- instead of repeating SECURITY DEFINER lookups per scanned row.
--
-- Preserves exact authorization semantics, grants, triggers, and function definitions.

-- ---------------------------------------------------------------------------------------------
-- 1. public.admin_roles (1 policy)
-- ---------------------------------------------------------------------------------------------
alter policy admin_roles_self_or_owner_select
  on public.admin_roles
  using (
    coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
    and (
      user_id = (select auth.uid())
      or (select public.is_admin_aal2(array['owner']))
    )
  );

-- ---------------------------------------------------------------------------------------------
-- 2. public.audit_log (1 policy)
-- ---------------------------------------------------------------------------------------------
alter policy audit_log_admin_select
  on public.audit_log
  using ((select public.is_admin_aal2(array['owner', 'moderator', 'support'])));

-- ---------------------------------------------------------------------------------------------
-- 3. public.community_answers (3 policies)
-- ---------------------------------------------------------------------------------------------
alter policy community_answers_select_visible
  on public.community_answers
  using (
    status = 'visible'
    or author_id = (select auth.uid())
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  );

alter policy community_answers_insert_adult
  on public.community_answers
  with check (
    author_id = (select auth.uid())
    and status = 'visible'
    and (select public.is_adult_declared())
  );

alter policy community_answers_update_own_or_mod
  on public.community_answers
  using (
    (author_id = (select auth.uid()) and status = 'visible')
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  )
  with check (
    (author_id = (select auth.uid()) and status = 'visible')
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  );

-- ---------------------------------------------------------------------------------------------
-- 4. public.community_questions (3 policies)
-- ---------------------------------------------------------------------------------------------
alter policy community_questions_select_visible
  on public.community_questions
  using (
    status = 'visible'
    or author_id = (select auth.uid())
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  );

alter policy community_questions_insert_adult
  on public.community_questions
  with check (
    author_id = (select auth.uid())
    and status = 'visible'
    and (select public.is_adult_declared())
  );

alter policy community_questions_update_own_or_mod
  on public.community_questions
  using (
    (author_id = (select auth.uid()) and status = 'visible')
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  )
  with check (
    (author_id = (select auth.uid()) and status = 'visible')
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  );

-- ---------------------------------------------------------------------------------------------
-- 5. public.community_reports (2 policies)
-- ---------------------------------------------------------------------------------------------
alter policy community_reports_mod_select
  on public.community_reports
  using ((select public.is_admin_aal2(array['owner', 'moderator'])));

alter policy community_reports_mod_update
  on public.community_reports
  using ((select public.is_admin_aal2(array['owner', 'moderator'])))
  with check ((select public.is_admin_aal2(array['owner', 'moderator'])));

-- ---------------------------------------------------------------------------------------------
-- 6. public.feature_flags (2 policies)
-- ---------------------------------------------------------------------------------------------
alter policy feature_flags_owner_insert
  on public.feature_flags
  with check ((select public.is_admin_aal2(array['owner'])));

alter policy feature_flags_owner_update
  on public.feature_flags
  using ((select public.is_admin_aal2(array['owner'])))
  with check ((select public.is_admin_aal2(array['owner'])));

-- ---------------------------------------------------------------------------------------------
-- 7. public.interview_debriefs (3 policies)
-- ---------------------------------------------------------------------------------------------
alter policy interview_debriefs_select_own_or_mod
  on public.interview_debriefs
  using (
    author_id = (select auth.uid())
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  );

alter policy interview_debriefs_insert_adult
  on public.interview_debriefs
  with check (
    author_id = (select auth.uid())
    and status = 'visible'
    and (select public.is_adult_declared())
  );

alter policy interview_debriefs_update_mod
  on public.interview_debriefs
  using ((select public.is_admin_aal2(array['owner', 'moderator'])))
  with check ((select public.is_admin_aal2(array['owner', 'moderator'])));

-- ---------------------------------------------------------------------------------------------
-- 8. public.moderation_actions (2 policies)
-- ---------------------------------------------------------------------------------------------
alter policy moderation_actions_mod_select
  on public.moderation_actions
  using ((select public.is_admin_aal2(array['owner', 'moderator', 'support'])));

alter policy moderation_actions_mod_insert
  on public.moderation_actions
  with check (
    actor_id = (select auth.uid())
    and (select public.is_admin_aal2(array['owner', 'moderator']))
  );

-- ---------------------------------------------------------------------------------------------
-- 9. public.practice_profiles (5 policies)
-- ---------------------------------------------------------------------------------------------
alter policy practice_profiles_select_adults
  on public.practice_profiles
  using (
    (select public.is_adult_declared())
    and ((active = true and status = 'visible') or user_id = (select auth.uid()))
  );

alter policy practice_profiles_select_mod
  on public.practice_profiles
  using ((select public.is_admin_aal2(array['owner', 'moderator'])));

alter policy practice_profiles_write_own_adult
  on public.practice_profiles
  with check (
    user_id = (select auth.uid())
    and (select public.is_adult_declared())
    and status = 'visible'
  );

alter policy practice_profiles_update_own_adult
  on public.practice_profiles
  using (
    user_id = (select auth.uid())
    and (select public.is_adult_declared())
    and status = 'visible'
  )
  with check (
    user_id = (select auth.uid())
    and (select public.is_adult_declared())
    and status = 'visible'
  );

alter policy practice_profiles_update_mod
  on public.practice_profiles
  using ((select public.is_admin_aal2(array['owner', 'moderator'])))
  with check ((select public.is_admin_aal2(array['owner', 'moderator'])));

-- ---------------------------------------------------------------------------------------------
-- 10. public.practice_requests (3 policies)
-- ---------------------------------------------------------------------------------------------
alter policy practice_requests_select_participant
  on public.practice_requests
  using (
    (select public.is_adult_declared())
    and (from_user_id = (select auth.uid()) or to_user_id = (select auth.uid()))
  );

alter policy practice_requests_insert_sender
  on public.practice_requests
  with check (
    from_user_id = (select auth.uid())
    and status = 'pending'
    and (select public.is_adult_declared())
  );

alter policy practice_requests_update_participant
  on public.practice_requests
  using (
    (select public.is_adult_declared())
    and status = 'pending'
    and (from_user_id = (select auth.uid()) or to_user_id = (select auth.uid()))
  )
  with check (
    (select public.is_adult_declared())
    and (
      (from_user_id = (select auth.uid()) and status = 'cancelled')
      or (to_user_id = (select auth.uid()) and status in ('accepted', 'declined'))
    )
  );

-- ---------------------------------------------------------------------------------------------
-- 11. public.submissions (2 policies)
-- ---------------------------------------------------------------------------------------------
alter policy submissions_admin_select
  on public.submissions
  using ((select public.is_admin_aal2(array['owner', 'editor', 'moderator', 'support'])));

alter policy submissions_admin_update
  on public.submissions
  using ((select public.is_admin_aal2(array['owner', 'editor'])))
  with check ((select public.is_admin_aal2(array['owner', 'editor'])));
