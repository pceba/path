-- Additive B-tree indexes for unfiltered chronological /admin moderation queries
-- on community_reports and moderation_actions. Matches submissions_created_at_idx
-- and audit_log_at_idx without altering existing composite indexes, RLS policies,
-- grants, or the append-only moderation_actions trigger.

create index if not exists community_reports_created_at_idx
  on public.community_reports (created_at desc);

create index if not exists moderation_actions_created_at_idx
  on public.moderation_actions (created_at desc);
