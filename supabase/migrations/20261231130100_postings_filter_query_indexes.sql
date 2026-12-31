-- Additive partial B-tree indexes for /ofertas postings filter queries.
-- Supports active postings filtered by city, level, or remote ordered by
-- (posted_at desc nulls last, first_seen_at desc) without indexing expired
-- rows or enabling extra PostgreSQL extensions.

create index if not exists postings_active_city_posted_idx
  on public.postings (city, posted_at desc nulls last, first_seen_at desc)
  where (active and city is not null);

create index if not exists postings_active_level_posted_idx
  on public.postings (level, posted_at desc nulls last, first_seen_at desc)
  where (active);

create index if not exists postings_active_remote_posted_idx
  on public.postings (posted_at desc nulls last, first_seen_at desc)
  where (active and remote);
