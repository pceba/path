-- Additive B-tree indexes for hot community, peer practice, interview debrief,
-- and public submission queries. Replaces sequential scans on directory feeds,
-- participant RLS lookups, GDPR account exports, admin triage, and the hourly
-- submission rate-limit check without altering RLS policies, triggers, or RPCs.

create index if not exists practice_profiles_active_updated_idx
  on public.practice_profiles (updated_at desc)
  where (active);

create index if not exists practice_profiles_active_industry_updated_idx
  on public.practice_profiles (industry_slug, updated_at desc)
  where (active);

create index if not exists practice_requests_from_idx
  on public.practice_requests (from_user_id, created_at desc);

create index if not exists community_questions_visible_created_idx
  on public.community_questions (created_at desc)
  where status = 'visible';

create index if not exists submissions_created_at_idx
  on public.submissions (created_at desc);

create index if not exists interview_debriefs_industry_firm_idx
  on public.interview_debriefs (industry_slug, firm_slug)
  where status = 'visible';

create index if not exists interview_debriefs_author_created_idx
  on public.interview_debriefs (author_id, created_at asc);
