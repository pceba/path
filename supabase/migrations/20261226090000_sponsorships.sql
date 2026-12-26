-- E27: Sponsored placements table with strict RLS.
-- Public visitors (anon/authenticated) can read ONLY active, in-window rows
-- (`active = true and starts_at <= now() and expires_at >= now()`).
-- All writes are restricted to service_role; editorial disclosure label is enforced by constraint.

create table public.sponsorships (
  id text primary key
    check (id ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  sponsor text not null
    check (char_length(btrim(sponsor)) between 1 and 120),
  title text not null
    check (char_length(btrim(title)) between 1 and 140),
  summary text not null
    check (char_length(btrim(summary)) between 1 and 400),
  href text not null
    check (href ~ '^https://[^\s]+$' and char_length(href) <= 500),
  cta_label text not null
    check (char_length(btrim(cta_label)) between 1 and 80),
  kind text not null
    check (kind in ('programa', 'evento', 'reto', 'newsletter')),
  industry_slugs text[] not null
    check (
      cardinality(industry_slugs) between 1 and 7
      and industry_slugs <@ array[
        'consultoria',
        'banca-de-inversion',
        'big-law',
        'private-equity',
        'data-science',
        'inteligencia-artificial',
        'emprendimiento'
      ]::text[]
    ),
  disclosure_label text not null default 'Patrocinado'
    check (disclosure_label = 'Patrocinado'),
  active boolean not null default true,
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint sponsorships_valid_window check (expires_at > starts_at)
);

create index sponsorships_active_window_idx
  on public.sponsorships (starts_at, expires_at)
  where active = true;

alter table public.sponsorships enable row level security;

-- Public clients may only read active, non-expired rows; writes require service_role.
revoke all on table public.sponsorships from public, anon, authenticated;
grant select on table public.sponsorships to anon, authenticated;

create policy sponsorships_public_read_active
  on public.sponsorships
  for select
  to anon, authenticated
  using (
    active = true
    and starts_at <= now()
    and expires_at >= now()
  );
