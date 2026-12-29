-- E21: Submissions inbox, thin /admin roles with MFA (aal2), feature flags,
-- aggregate metrics RPC, and DB-enforced append-only audit log (`docs/strategy/09-admin-system.md`).

-- ---------------------------------------------------------------------------------------------
-- 1. Admin roles (managed out-of-band via service_role / Studio; never writable from web app)
-- ---------------------------------------------------------------------------------------------
create table public.admin_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'moderator', 'support')),
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now()
);

alter table public.admin_roles enable row level security;

revoke all on table public.admin_roles from public, anon, authenticated;
grant select on table public.admin_roles to authenticated;

-- Helper: checks whether the current JWT has MFA (aal2) and holds one of the allowed admin roles.
create or replace function public.is_admin_aal2(
  allowed_roles text[] default array['owner', 'editor', 'moderator', 'support']
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (
      select 1
      from public.admin_roles r
      where r.user_id = auth.uid()
        and r.role = any(allowed_roles)
    );
$$;

revoke all on function public.is_admin_aal2(text[]) from public;
grant execute on function public.is_admin_aal2(text[]) to authenticated, service_role;

create or replace function public.current_admin_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select r.role
  from public.admin_roles r
  where coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and r.user_id = auth.uid()
  limit 1;
$$;

revoke all on function public.current_admin_role() from public;
grant execute on function public.current_admin_role() to authenticated, service_role;

create policy admin_roles_self_or_owner_select
  on public.admin_roles
  for select
  to authenticated
  using (
    coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and (
      user_id = auth.uid()
      or public.is_admin_aal2(array['owner'])
    )
  );

-- ---------------------------------------------------------------------------------------------
-- 2. Append-only audit log (written by DB triggers; never updatable or deletable)
-- ---------------------------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references auth.users (id) on delete set null,
  role text not null check (role in ('owner', 'editor', 'moderator', 'support', 'service')),
  action text not null check (char_length(btrim(action)) between 1 and 80),
  target_table text not null check (char_length(btrim(target_table)) between 1 and 80),
  target_id text not null check (char_length(btrim(target_id)) between 1 and 120),
  reason text check (reason is null or char_length(reason) <= 500),
  before jsonb,
  after jsonb
);

create index audit_log_at_idx on public.audit_log (at desc);
create index audit_log_target_idx on public.audit_log (target_table, target_id);

alter table public.audit_log enable row level security;

revoke all on table public.audit_log from public, anon, authenticated;
grant select on table public.audit_log to authenticated;

create policy audit_log_admin_select
  on public.audit_log
  for select
  to authenticated
  using (public.is_admin_aal2(array['owner', 'moderator', 'support']));

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_log is append-only' using errcode = '42501';
end;
$$;

create trigger audit_log_no_update_or_delete
  before update or delete on public.audit_log
  for each row
  execute function public.prevent_audit_log_mutation();

-- ---------------------------------------------------------------------------------------------
-- 3. Public submissions inbox (clubs, events, corrections, company suggestions, sponsorships)
-- ---------------------------------------------------------------------------------------------
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('asociacion', 'evento', 'correccion', 'empresa', 'patrocinio')),
  title text not null check (char_length(btrim(title)) between 3 and 160),
  organization text check (organization is null or char_length(btrim(organization)) <= 120),
  industry_slug text check (
    industry_slug is null
    or industry_slug in (
      'consultoria',
      'banca-de-inversion',
      'big-law',
      'private-equity',
      'data-science',
      'inteligencia-artificial',
      'emprendimiento'
    )
  ),
  url text check (url is null or (url ~ '^https://[^\s]+$' and char_length(url) <= 500)),
  details text not null check (char_length(btrim(details)) between 10 and 2000),
  contact_email text check (
    contact_email is null
    or (contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(contact_email) <= 254)
  ),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'archived')),
  review_note text check (review_note is null or char_length(review_note) <= 500),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index submissions_status_created_idx on public.submissions (status, created_at desc);

alter table public.submissions enable row level security;

revoke all on table public.submissions from public, anon, authenticated;
grant select, update on table public.submissions to authenticated;

create policy submissions_admin_select
  on public.submissions
  for select
  to authenticated
  using (public.is_admin_aal2(array['owner', 'editor', 'moderator', 'support']));

create policy submissions_admin_update
  on public.submissions
  for update
  to authenticated
  using (public.is_admin_aal2(array['owner', 'editor']))
  with check (public.is_admin_aal2(array['owner', 'editor']));

-- Public intake RPC: inserts a pending submission without exposing read access to anon/authenticated.
create or replace function public.submit_public_submission(
  p_kind text,
  p_title text,
  p_details text,
  p_organization text default null,
  p_industry_slug text default null,
  p_url text default null,
  p_contact_email text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_recent_count bigint;
begin
  -- Soft global flood brake: max 100 public submissions per hour across the app.
  select pg_catalog.count(*)
  into v_recent_count
  from public.submissions
  where created_at >= now() - interval '1 hour';

  if v_recent_count >= 100 then
    raise exception 'submission rate limit reached' using errcode = '54000';
  end if;

  insert into public.submissions (
    kind,
    title,
    details,
    organization,
    industry_slug,
    url,
    contact_email,
    status
  )
  values (
    btrim(p_kind),
    btrim(p_title),
    btrim(p_details),
    nullif(btrim(coalesce(p_organization, '')), ''),
    nullif(btrim(coalesce(p_industry_slug, '')), ''),
    nullif(btrim(coalesce(p_url, '')), ''),
    nullif(lower(btrim(coalesce(p_contact_email, ''))), ''),
    'pending'
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.submit_public_submission(text, text, text, text, text, text, text) from public;
grant execute on function public.submit_public_submission(text, text, text, text, text, text, text)
  to anon, authenticated, service_role;

-- Audit trigger on submissions updates
create or replace function public.audit_submissions_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := coalesce(public.current_admin_role(), 'service');
  insert into public.audit_log (actor_id, role, action, target_table, target_id, reason, before, after)
  values (
    auth.uid(),
    v_role,
    'submission.' || new.status,
    'submissions',
    new.id::text,
    new.review_note,
    jsonb_build_object('status', old.status, 'review_note', old.review_note),
    jsonb_build_object('status', new.status, 'review_note', new.review_note)
  );
  return new;
end;
$$;

create trigger submissions_audit_after_update
  after update on public.submissions
  for each row
  when (old.status is distinct from new.status or old.review_note is distinct from new.review_note)
  execute function public.audit_submissions_update();

-- ---------------------------------------------------------------------------------------------
-- 4. Runtime feature flags (`09-admin-system.md` §6)
-- ---------------------------------------------------------------------------------------------
create table public.feature_flags (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,62}$'),
  enabled boolean not null default false,
  environments text[] not null default array['production']::text[]
    check (
      cardinality(environments) between 1 and 3
      and environments <@ array['development', 'preview', 'production']::text[]
    ),
  note text not null default '' check (char_length(note) <= 300),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.feature_flags enable row level security;

revoke all on table public.feature_flags from public, anon, authenticated;
grant select on table public.feature_flags to anon, authenticated;
grant insert, update on table public.feature_flags to authenticated;

create policy feature_flags_public_select
  on public.feature_flags
  for select
  to anon, authenticated
  using (true);

create policy feature_flags_owner_insert
  on public.feature_flags
  for insert
  to authenticated
  with check (public.is_admin_aal2(array['owner']));

create policy feature_flags_owner_update
  on public.feature_flags
  for update
  to authenticated
  using (public.is_admin_aal2(array['owner']))
  with check (public.is_admin_aal2(array['owner']));

create or replace function public.audit_feature_flags_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := coalesce(public.current_admin_role(), 'service');
  insert into public.audit_log (actor_id, role, action, target_table, target_id, reason, before, after)
  values (
    auth.uid(),
    v_role,
    case when tg_op = 'INSERT' then 'flag.create' else 'flag.update' end,
    'feature_flags',
    new.key,
    nullif(btrim(new.note), ''),
    case when tg_op = 'UPDATE' then jsonb_build_object('enabled', old.enabled, 'environments', old.environments) else null end,
    jsonb_build_object('enabled', new.enabled, 'environments', new.environments)
  );
  return new;
end;
$$;

create trigger feature_flags_audit_after_write
  after insert or update on public.feature_flags
  for each row
  execute function public.audit_feature_flags_change();

insert into public.feature_flags (key, enabled, environments, note)
values
  ('community_questions', false, array['production'], 'Preguntas y respuestas de comunidad (Fase F)'),
  ('peer_practice', false, array['production'], 'Práctica en pareja 18+ (Fase F)'),
  ('sponsored_placements', false, array['production'], 'Bloques patrocinados en hubs y calendario (E20/E27)'),
  ('alerts_send', false, array['production'], 'Envío automático de alertas semanales (E07)')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------------------------
-- 5. Admin-only aggregate metrics summary RPC (preserves zero direct table grants on metrics_daily)
-- ---------------------------------------------------------------------------------------------
create or replace function public.admin_metrics_summary(p_days integer default 14)
returns table (
  day date,
  key text,
  count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 14), 1), 90);
begin
  if not public.is_admin_aal2(array['owner', 'editor', 'moderator', 'support']) then
    raise exception 'admin aal2 required' using errcode = '42501';
  end if;

  return query
  select m.day, m.key, m.count
  from public.metrics_daily m
  where m.day >= current_date - (v_days - 1)
  order by m.day desc, m.count desc, m.key asc
  limit 500;
end;
$$;

revoke all on function public.admin_metrics_summary(integer) from public;
grant execute on function public.admin_metrics_summary(integer) to authenticated, service_role;
