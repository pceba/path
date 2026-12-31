-- Enable pg_trgm in the extensions schema and add a partial GIN trigram index on
-- active postings company names to accelerate per-company ILIKE and equality lookups
-- on /empresas/[slug].

create extension if not exists pg_trgm with schema extensions;

create index if not exists postings_active_company_trgm_idx
  on public.postings
  using gin (company extensions.gin_trgm_ops)
  where (active);
