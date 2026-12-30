-- Additive partial B-tree indexes for active postings queries.
-- Supports cw-alerts (first_seen_at desc) and /ofertas, /encaje, /empresas/[slug]
-- (posted_at desc nulls last, first_seen_at desc, optionally filtered by industry)
-- without indexing expired rows or enabling extra PostgreSQL extensions.

create index if not exists postings_active_first_seen_idx
  on public.postings (first_seen_at desc)
  where (active);

create index if not exists postings_active_posted_first_seen_idx
  on public.postings (posted_at desc nulls last, first_seen_at desc)
  where (active);

create index if not exists postings_active_industry_posted_idx
  on public.postings (industry, posted_at desc nulls last, first_seen_at desc)
  where (active);
