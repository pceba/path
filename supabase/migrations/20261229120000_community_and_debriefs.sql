-- E32 (Q&A 16+ read / 18+ post + DSA moderation), E33 (Peer Practice 18+), and
-- E34 (Interview Debriefs published only when >= 3 reports exist).
-- All public exposure remains gated behind `public.feature_flags` (default OFF).

-- ---------------------------------------------------------------------------------------------
-- 1. Explicit 18+ adult declaration on profiles (no DNI, no full birth date)
-- ---------------------------------------------------------------------------------------------
alter table public.profiles
  add column if not exists adult_declared_at timestamptz;

create or replace function public.is_adult_declared()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.adult_declared_at is not null
      and extract(year from now())::integer - p.birth_year >= 18
  );
$$;

revoke all on function public.is_adult_declared() from public;
grant execute on function public.is_adult_declared() to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- 2. E32: Community Q&A (read 16+/public when enabled, post 18+, DSA notice & action)
-- ---------------------------------------------------------------------------------------------
create table public.community_questions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users (id) on delete set null,
  industry_slug text not null check (
    industry_slug in (
      'consultoria',
      'banca-de-inversion',
      'big-law',
      'private-equity',
      'data-science',
      'inteligencia-artificial',
      'emprendimiento'
    )
  ),
  title text not null check (char_length(btrim(title)) between 10 and 160),
  body text not null check (char_length(btrim(body)) between 20 and 4000),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index community_questions_industry_idx
  on public.community_questions (industry_slug, created_at desc)
  where status = 'visible';

alter table public.community_questions enable row level security;

revoke all on table public.community_questions from public, anon, authenticated;
grant select on table public.community_questions to anon, authenticated;
grant insert, update, delete on table public.community_questions to authenticated;

create policy community_questions_select_visible
  on public.community_questions
  for select
  to anon, authenticated
  using (
    status = 'visible'
    or author_id = (select auth.uid())
    or public.is_admin_aal2(array['owner', 'moderator'])
  );

create policy community_questions_insert_adult
  on public.community_questions
  for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and status = 'visible'
    and public.is_adult_declared()
  );

create policy community_questions_update_own_or_mod
  on public.community_questions
  for update
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_admin_aal2(array['owner', 'moderator'])
  )
  with check (
    (author_id = (select auth.uid()) and status = 'visible')
    or public.is_admin_aal2(array['owner', 'moderator'])
  );

create policy community_questions_delete_own
  on public.community_questions
  for delete
  to authenticated
  using (author_id = (select auth.uid()));

create table public.community_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.community_questions (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(btrim(body)) between 15 and 4000),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index community_answers_question_idx
  on public.community_answers (question_id, created_at asc)
  where status = 'visible';

alter table public.community_answers enable row level security;

revoke all on table public.community_answers from public, anon, authenticated;
grant select on table public.community_answers to anon, authenticated;
grant insert, update, delete on table public.community_answers to authenticated;

create policy community_answers_select_visible
  on public.community_answers
  for select
  to anon, authenticated
  using (
    status = 'visible'
    or author_id = (select auth.uid())
    or public.is_admin_aal2(array['owner', 'moderator'])
  );

create policy community_answers_insert_adult
  on public.community_answers
  for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and status = 'visible'
    and public.is_adult_declared()
  );

create policy community_answers_update_own_or_mod
  on public.community_answers
  for update
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_admin_aal2(array['owner', 'moderator'])
  )
  with check (
    (author_id = (select auth.uid()) and status = 'visible')
    or public.is_admin_aal2(array['owner', 'moderator'])
  );

create policy community_answers_delete_own
  on public.community_answers
  for delete
  to authenticated
  using (author_id = (select auth.uid()));

-- DSA Notice-and-Action reports
create table public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users (id) on delete set null,
  target_type text not null check (target_type in ('question', 'answer', 'debrief', 'practice_profile')),
  target_id uuid not null,
  category text not null check (
    category in ('spam', 'harassment', 'misinformation', 'minor_safety', 'illegal', 'other')
  ),
  details text not null check (char_length(btrim(details)) between 10 and 1000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index community_reports_status_idx on public.community_reports (status, created_at desc);

alter table public.community_reports enable row level security;

revoke all on table public.community_reports from public, anon, authenticated;
grant select, insert, update on table public.community_reports to authenticated;

create policy community_reports_insert_authenticated
  on public.community_reports
  for insert
  to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open'
  );

create policy community_reports_mod_select
  on public.community_reports
  for select
  to authenticated
  using (public.is_admin_aal2(array['owner', 'moderator']));

create policy community_reports_mod_update
  on public.community_reports
  for update
  to authenticated
  using (public.is_admin_aal2(array['owner', 'moderator']))
  with check (public.is_admin_aal2(array['owner', 'moderator']));

-- DSA Art. 17 append-only moderation actions / statements of reasons
create table public.moderation_actions (
  id bigint generated always as identity primary key,
  report_id uuid references public.community_reports (id) on delete set null,
  actor_id uuid references auth.users (id) on delete set null,
  target_type text not null check (target_type in ('question', 'answer', 'debrief', 'practice_profile', 'user')),
  target_id uuid not null,
  action text not null check (action in ('hide', 'remove', 'restore', 'dismiss', 'restrict_user')),
  reason_code text not null check (
    reason_code in ('spam', 'harassment', 'misinformation', 'minor_safety', 'illegal', 'off_topic', 'other')
  ),
  statement_of_reasons text not null check (char_length(btrim(statement_of_reasons)) between 10 and 1000),
  created_at timestamptz not null default now()
);

create index moderation_actions_target_idx on public.moderation_actions (target_type, target_id, created_at desc);

alter table public.moderation_actions enable row level security;

revoke all on table public.moderation_actions from public, anon, authenticated;
grant select, insert on table public.moderation_actions to authenticated;

create policy moderation_actions_mod_select
  on public.moderation_actions
  for select
  to authenticated
  using (public.is_admin_aal2(array['owner', 'moderator', 'support']));

create policy moderation_actions_mod_insert
  on public.moderation_actions
  for insert
  to authenticated
  with check (
    actor_id = (select auth.uid())
    and public.is_admin_aal2(array['owner', 'moderator'])
  );

create or replace function public.prevent_moderation_actions_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'moderation_actions is append-only' using errcode = '42501';
end;
$$;

create trigger moderation_actions_no_update_or_delete
  before update or delete on public.moderation_actions
  for each row
  execute function public.prevent_moderation_actions_mutation();

-- ---------------------------------------------------------------------------------------------
-- 3. E33: Peer Practice (strictly 18+ declared)
-- ---------------------------------------------------------------------------------------------
create table public.practice_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  industry_slug text not null check (
    industry_slug in (
      'consultoria',
      'banca-de-inversion',
      'big-law',
      'private-equity',
      'data-science',
      'inteligencia-artificial',
      'emprendimiento'
    )
  ),
  practice_kind text not null check (practice_kind in ('caso', 'tecnica', 'fit', 'modelizacion')),
  availability_slots text[] not null default '{}' check (cardinality(availability_slots) <= 14),
  bio text not null default '' check (char_length(bio) <= 400),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.practice_profiles enable row level security;

revoke all on table public.practice_profiles from public, anon, authenticated;
grant select, insert, update, delete on table public.practice_profiles to authenticated;

create policy practice_profiles_select_adults
  on public.practice_profiles
  for select
  to authenticated
  using (
    public.is_adult_declared()
    and (active = true or user_id = (select auth.uid()))
  );

create policy practice_profiles_write_own_adult
  on public.practice_profiles
  for insert
  to authenticated
  with check (user_id = (select auth.uid()) and public.is_adult_declared());

create policy practice_profiles_update_own_adult
  on public.practice_profiles
  for update
  to authenticated
  using (user_id = (select auth.uid()) and public.is_adult_declared())
  with check (user_id = (select auth.uid()) and public.is_adult_declared());

create policy practice_profiles_delete_own
  on public.practice_profiles
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

create table public.practice_requests (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references auth.users (id) on delete cascade,
  to_user_id uuid not null references auth.users (id) on delete cascade,
  message text not null check (char_length(btrim(message)) between 5 and 500),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint practice_requests_distinct_users check (from_user_id <> to_user_id)
);

create index practice_requests_to_idx on public.practice_requests (to_user_id, status, created_at desc);

alter table public.practice_requests enable row level security;

revoke all on table public.practice_requests from public, anon, authenticated;
grant select, insert, update, delete on table public.practice_requests to authenticated;

create policy practice_requests_select_participant
  on public.practice_requests
  for select
  to authenticated
  using (
    public.is_adult_declared()
    and (from_user_id = (select auth.uid()) or to_user_id = (select auth.uid()))
  );

create policy practice_requests_insert_sender
  on public.practice_requests
  for insert
  to authenticated
  with check (
    from_user_id = (select auth.uid())
    and status = 'pending'
    and public.is_adult_declared()
  );

create policy practice_requests_update_participant
  on public.practice_requests
  for update
  to authenticated
  using (
    public.is_adult_declared()
    and (from_user_id = (select auth.uid()) or to_user_id = (select auth.uid()))
  )
  with check (
    public.is_adult_declared()
    and (
      (from_user_id = (select auth.uid()) and status in ('pending', 'cancelled'))
      or (to_user_id = (select auth.uid()) and status in ('accepted', 'declined'))
    )
  );

create policy practice_requests_delete_sender
  on public.practice_requests
  for delete
  to authenticated
  using (from_user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------------------------
-- 4. E34: Interview Debriefs (published ONLY in aggregate when >= 3 visible reports exist)
-- ---------------------------------------------------------------------------------------------
create table public.interview_debriefs (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  firm_slug text not null check (firm_slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  industry_slug text not null check (
    industry_slug in (
      'consultoria',
      'banca-de-inversion',
      'big-law',
      'private-equity',
      'data-science',
      'inteligencia-artificial',
      'emprendimiento'
    )
  ),
  role_level text not null check (role_level in ('practicas', 'graduado', 'junior')),
  process_year smallint not null check (process_year between 2024 and 2035),
  rounds_count smallint not null check (rounds_count between 1 and 12),
  difficulty smallint not null check (difficulty between 1 and 5),
  summary text not null check (char_length(btrim(summary)) between 20 and 2000),
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now()
);

create index interview_debriefs_firm_idx
  on public.interview_debriefs (firm_slug, industry_slug)
  where status = 'visible';

alter table public.interview_debriefs enable row level security;

revoke all on table public.interview_debriefs from public, anon, authenticated;
grant select, insert, delete on table public.interview_debriefs to authenticated;

-- Individual debrief rows are readable ONLY by their own author or moderators (never public directly).
create policy interview_debriefs_select_own_or_mod
  on public.interview_debriefs
  for select
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_admin_aal2(array['owner', 'moderator'])
  );

create policy interview_debriefs_insert_adult
  on public.interview_debriefs
  for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and status = 'visible'
    and public.is_adult_declared()
  );

create policy interview_debriefs_delete_own
  on public.interview_debriefs
  for delete
  to authenticated
  using (author_id = (select auth.uid()));

-- Public aggregate RPC: enforces the >= 3 reports threshold per (firm_slug, industry_slug).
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
  where d.status = 'visible'
    and (p_industry_slug is null or d.industry_slug = p_industry_slug)
  group by d.firm_slug, d.industry_slug
  having count(*) >= 3
  order by count(*) desc, d.firm_slug asc;
$$;

revoke all on function public.published_interview_debriefs(text) from public;
grant execute on function public.published_interview_debriefs(text) to anon, authenticated, service_role;

-- Seed interview_debriefs feature flag (OFF by default).
insert into public.feature_flags (key, enabled, environments, note)
values (
  'interview_debriefs',
  false,
  array['production'],
  'Informes agregados de entrevistas con mínimo de 3 reportes por empresa (E34)'
)
on conflict (key) do nothing;
