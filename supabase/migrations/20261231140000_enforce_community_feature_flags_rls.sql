-- Enforce community feature flags (`public.feature_flags`) directly in PostgreSQL
-- RLS policies and `public.published_interview_debriefs(text)` so pre-launch gates
-- and emergency kill-switches hold against direct PostgREST traffic.
--
-- Preserves:
--   - AAL2 owner/moderator access (`public.is_admin_aal2(array['owner', 'moderator'])`)
--     while flags are OFF so DSA moderation workflows continue uninterrupted.
--   - Own-row SELECT on `practice_profiles`, `practice_requests`, and
--     `interview_debriefs` while flags are OFF for GDPR Art. 20 self-data export.
--   - All existing ownership, `is_adult_declared()`, and moderation status guards.

-- ---------------------------------------------------------------------------------------------
-- 1. Shared fail-closed feature-flag helper
-- ---------------------------------------------------------------------------------------------
create or replace function public.is_feature_enabled(p_key text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.feature_flags f
    where f.key = p_key
      and f.enabled = true
  );
$$;

revoke all on function public.is_feature_enabled(text) from public;
grant execute on function public.is_feature_enabled(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- 2. public.community_questions (gated by 'community_questions')
-- ---------------------------------------------------------------------------------------------
drop policy community_questions_select_visible_anon on public.community_questions;

create policy community_questions_select_visible_anon
  on public.community_questions
  for select
  to anon
  using (
    (select public.is_feature_enabled('community_questions'))
    and status = 'visible'
  );

drop policy community_questions_select_visible on public.community_questions;

create policy community_questions_select_visible
  on public.community_questions
  for select
  to authenticated
  using (
    (
      (select public.is_feature_enabled('community_questions'))
      and (status = 'visible' or author_id = (select auth.uid()))
    )
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  );

drop policy community_questions_insert_adult on public.community_questions;

create policy community_questions_insert_adult
  on public.community_questions
  for insert
  to authenticated
  with check (
    (select public.is_feature_enabled('community_questions'))
    and author_id = (select auth.uid())
    and status = 'visible'
    and (select public.is_adult_declared())
  );

drop policy community_questions_update_own_or_mod on public.community_questions;

create policy community_questions_update_own_or_mod
  on public.community_questions
  for update
  to authenticated
  using (
    (
      (select public.is_feature_enabled('community_questions'))
      and author_id = (select auth.uid())
      and status = 'visible'
    )
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  )
  with check (
    (
      (select public.is_feature_enabled('community_questions'))
      and author_id = (select auth.uid())
      and status = 'visible'
    )
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  );

drop policy community_questions_delete_own on public.community_questions;

create policy community_questions_delete_own
  on public.community_questions
  for delete
  to authenticated
  using (
    (select public.is_feature_enabled('community_questions'))
    and author_id = (select auth.uid())
  );

-- ---------------------------------------------------------------------------------------------
-- 3. public.community_answers (gated by 'community_questions')
-- ---------------------------------------------------------------------------------------------
drop policy community_answers_select_visible_anon on public.community_answers;

create policy community_answers_select_visible_anon
  on public.community_answers
  for select
  to anon
  using (
    (select public.is_feature_enabled('community_questions'))
    and status = 'visible'
  );

drop policy community_answers_select_visible on public.community_answers;

create policy community_answers_select_visible
  on public.community_answers
  for select
  to authenticated
  using (
    (
      (select public.is_feature_enabled('community_questions'))
      and (status = 'visible' or author_id = (select auth.uid()))
    )
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  );

drop policy community_answers_insert_adult on public.community_answers;

create policy community_answers_insert_adult
  on public.community_answers
  for insert
  to authenticated
  with check (
    (select public.is_feature_enabled('community_questions'))
    and author_id = (select auth.uid())
    and status = 'visible'
    and (select public.is_adult_declared())
  );

drop policy community_answers_update_own_or_mod on public.community_answers;

create policy community_answers_update_own_or_mod
  on public.community_answers
  for update
  to authenticated
  using (
    (
      (select public.is_feature_enabled('community_questions'))
      and author_id = (select auth.uid())
      and status = 'visible'
    )
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  )
  with check (
    (
      (select public.is_feature_enabled('community_questions'))
      and author_id = (select auth.uid())
      and status = 'visible'
    )
    or (select public.is_admin_aal2(array['owner', 'moderator']))
  );

drop policy community_answers_delete_own on public.community_answers;

create policy community_answers_delete_own
  on public.community_answers
  for delete
  to authenticated
  using (
    (select public.is_feature_enabled('community_questions'))
    and author_id = (select auth.uid())
  );

-- ---------------------------------------------------------------------------------------------
-- 4. public.community_reports (insert gated by any enabled community feature flag)
-- ---------------------------------------------------------------------------------------------
drop policy community_reports_insert_authenticated on public.community_reports;

create policy community_reports_insert_authenticated
  on public.community_reports
  for insert
  to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open'
    and (
      (select public.is_feature_enabled('community_questions'))
      or (select public.is_feature_enabled('peer_practice'))
      or (select public.is_feature_enabled('interview_debriefs'))
    )
  );

-- ---------------------------------------------------------------------------------------------
-- 5. public.practice_profiles (peer discovery & mutations gated by 'peer_practice';
--    own-row SELECT preserved for GDPR Art. 20 export; moderator policies preserved)
-- ---------------------------------------------------------------------------------------------
drop policy practice_profiles_select_adults on public.practice_profiles;

create policy practice_profiles_select_adults
  on public.practice_profiles
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (
      (select public.is_feature_enabled('peer_practice'))
      and (select public.is_adult_declared())
      and active = true
      and status = 'visible'
    )
  );

drop policy practice_profiles_write_own_adult on public.practice_profiles;

create policy practice_profiles_write_own_adult
  on public.practice_profiles
  for insert
  to authenticated
  with check (
    (select public.is_feature_enabled('peer_practice'))
    and user_id = (select auth.uid())
    and (select public.is_adult_declared())
    and status = 'visible'
  );

drop policy practice_profiles_update_own_adult on public.practice_profiles;

create policy practice_profiles_update_own_adult
  on public.practice_profiles
  for update
  to authenticated
  using (
    (select public.is_feature_enabled('peer_practice'))
    and user_id = (select auth.uid())
    and (select public.is_adult_declared())
    and status = 'visible'
  )
  with check (
    (select public.is_feature_enabled('peer_practice'))
    and user_id = (select auth.uid())
    and (select public.is_adult_declared())
    and status = 'visible'
  );

drop policy practice_profiles_delete_own on public.practice_profiles;

create policy practice_profiles_delete_own
  on public.practice_profiles
  for delete
  to authenticated
  using (
    (select public.is_feature_enabled('peer_practice'))
    and user_id = (select auth.uid())
    and status = 'visible'
  );

-- ---------------------------------------------------------------------------------------------
-- 6. public.practice_requests (mutations gated by 'peer_practice';
--    participant own-row SELECT preserved for GDPR Art. 20 export)
-- ---------------------------------------------------------------------------------------------
drop policy practice_requests_insert_sender on public.practice_requests;

create policy practice_requests_insert_sender
  on public.practice_requests
  for insert
  to authenticated
  with check (
    (select public.is_feature_enabled('peer_practice'))
    and from_user_id = (select auth.uid())
    and status = 'pending'
    and (select public.is_adult_declared())
    and public.is_eligible_practice_recipient(to_user_id)
  );

drop policy practice_requests_update_participant on public.practice_requests;

create policy practice_requests_update_participant
  on public.practice_requests
  for update
  to authenticated
  using (
    (select public.is_feature_enabled('peer_practice'))
    and (select public.is_adult_declared())
    and status = 'pending'
    and (from_user_id = (select auth.uid()) or to_user_id = (select auth.uid()))
  )
  with check (
    (select public.is_feature_enabled('peer_practice'))
    and (select public.is_adult_declared())
    and (
      (from_user_id = (select auth.uid()) and status = 'cancelled')
      or (to_user_id = (select auth.uid()) and status in ('accepted', 'declined'))
    )
  );

drop policy practice_requests_delete_sender on public.practice_requests;

create policy practice_requests_delete_sender
  on public.practice_requests
  for delete
  to authenticated
  using (
    (select public.is_feature_enabled('peer_practice'))
    and from_user_id = (select auth.uid())
  );

-- ---------------------------------------------------------------------------------------------
-- 7. public.interview_debriefs and public.published_interview_debriefs(text)
--    (gated by 'interview_debriefs'; own-row and moderator SELECT/UPDATE preserved)
-- ---------------------------------------------------------------------------------------------
drop policy interview_debriefs_insert_adult on public.interview_debriefs;

create policy interview_debriefs_insert_adult
  on public.interview_debriefs
  for insert
  to authenticated
  with check (
    (select public.is_feature_enabled('interview_debriefs'))
    and author_id = (select auth.uid())
    and status = 'visible'
    and (select public.is_adult_declared())
  );

drop policy interview_debriefs_delete_own on public.interview_debriefs;

create policy interview_debriefs_delete_own
  on public.interview_debriefs
  for delete
  to authenticated
  using (
    (select public.is_feature_enabled('interview_debriefs'))
    and author_id = (select auth.uid())
  );

create or replace function public.published_interview_debriefs(p_industry_slug text default null)
returns table (
  firm_slug text,
  industry_slug text,
  report_count bigint,
  avg_rounds numeric(4, 1),
  avg_difficulty numeric(3, 1),
  latest_year smallint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    d.firm_slug,
    d.industry_slug,
    count(*)::bigint as report_count,
    round(avg(d.rounds_count)::numeric, 1) as avg_rounds,
    round(avg(d.difficulty)::numeric, 1) as avg_difficulty,
    max(d.process_year) as latest_year
  from public.interview_debriefs d
  where public.is_feature_enabled('interview_debriefs')
    and d.status = 'visible'
    and (p_industry_slug is null or d.industry_slug = p_industry_slug)
  group by d.firm_slug, d.industry_slug
  having count(*) >= 3
  order by count(*) desc, d.firm_slug asc;
$$;
