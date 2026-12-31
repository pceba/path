-- Verify additive single-column partial B-tree indexes for /ofertas filter queries on
-- public.postings (city, level, remote), plus EXPLAIN (costs off) checks under anon RLS
-- confirming index plans without Seq Scan on seeded rows.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------------------------
-- 1. Verify all 3 new postings filter indexes exist in pg_indexes with exact definitions
-- ---------------------------------------------------------------------------------------------
select is(
  (
    select indexdef
    from pg_indexes
    where schemaname = 'public'
      and tablename = 'postings'
      and indexname = expected.indexname
  ),
  expected.indexdef,
  expected.indexname || ' exists with exact btree definition and partial predicate'
)
from (
  values
    (
      'postings_active_city_posted_idx',
      'CREATE INDEX postings_active_city_posted_idx ON public.postings USING btree (city, posted_at DESC NULLS LAST, first_seen_at DESC) WHERE (active AND (city IS NOT NULL))'
    ),
    (
      'postings_active_level_posted_idx',
      'CREATE INDEX postings_active_level_posted_idx ON public.postings USING btree (level, posted_at DESC NULLS LAST, first_seen_at DESC) WHERE active'
    ),
    (
      'postings_active_remote_posted_idx',
      'CREATE INDEX postings_active_remote_posted_idx ON public.postings USING btree (posted_at DESC NULLS LAST, first_seen_at DESC) WHERE (active AND remote)'
    )
) as expected(indexname, indexdef);

-- ---------------------------------------------------------------------------------------------
-- 2. Seed realistic postings rows so the PostgreSQL planner chooses index plans
-- ---------------------------------------------------------------------------------------------
create function pg_temp.explain_text(p_sql text)
returns text
language plpgsql
as $$
declare
  v_line text;
  v_plan text := '';
begin
  for v_line in execute 'explain (costs off) ' || p_sql loop
    v_plan := v_plan || v_line || E'\n';
  end loop;
  return v_plan;
end;
$$;

grant execute on function pg_temp.explain_text(text) to anon, authenticated;

insert into public.postings (
  source,
  external_id,
  source_url,
  company,
  title,
  location,
  city,
  remote,
  level,
  industry,
  posted_at,
  first_seen_at,
  last_seen_at,
  active
)
select
  (array['remotive', 'jobicy', 'adzuna'])[1 + (g % 3)],
  'idx-posting-' || g,
  'https://example.test/jobs/' || g,
  'Company ' || (1 + (g % 50)),
  'Junior Role #' || g || ' ' || repeat('analytics consulting engineering ', 4),
  'Spain',
  case
    when g % 10 = 0 then null
    else (array['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Bilbao', 'Malaga', 'Zaragoza'])[1 + ((g / 7) % 7)]
  end,
  (g % 9 = 0),
  case
    when g % 13 = 0 then 'intern'
    when g % 8 = 0 then 'trainee'
    when g % 5 = 0 then 'analyst'
    when g % 3 = 0 then 'graduate'
    else 'junior'
  end,
  (array['consulting', 'ai', 'data-science', 'private-equity', 'investment-banking', 'big-law', 'entrepreneurship'])[1 + (g % 7)],
  case when g % 15 = 0 then null else now() - (((g * 7919) % 10000) * interval '10 minutes') end,
  now() - (((g * 6271) % 10000) * interval '5 minutes'),
  now() - (((g * 4993) % 10000) * interval '2 minutes'),
  (g % 2 = 0)
from generate_series(1, 10000) as g;

analyze public.postings;

-- ---------------------------------------------------------------------------------------------
-- 3. EXPLAIN (costs off) plan checks under anon RLS ("postings are public")
-- ---------------------------------------------------------------------------------------------
set local role anon;

-- 3a. Single-column filter: city = 'Madrid'
select matches(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and city = 'Madrid'
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  '(Index Scan|Index Only Scan).*postings_active_city_posted_idx',
  'postings city filter under anon RLS uses postings_active_city_posted_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and city = 'Madrid'
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  'Seq Scan',
  'postings city filter under anon RLS avoids Seq Scan'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and city = 'Madrid'
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  'Sort',
  'postings city filter under anon RLS avoids extra Sort step'
);

-- 3b. Single-column filter: level = 'intern'
select matches(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and level = 'intern'
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  '(Index Scan|Index Only Scan).*postings_active_level_posted_idx',
  'postings level filter under anon RLS uses postings_active_level_posted_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and level = 'intern'
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  'Seq Scan',
  'postings level filter under anon RLS avoids Seq Scan'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and level = 'intern'
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  'Sort',
  'postings level filter under anon RLS avoids extra Sort step'
);

-- 3c. Single-column filter: remote = true
select matches(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and remote = true
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  '(Index Scan|Index Only Scan).*postings_active_remote_posted_idx',
  'postings remote filter under anon RLS uses postings_active_remote_posted_idx'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and remote = true
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  'Seq Scan',
  'postings remote filter under anon RLS avoids Seq Scan'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and remote = true
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  'Sort',
  'postings remote filter under anon RLS avoids extra Sort step'
);

-- 3d. Multi-filter query: industry + city
select matches(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and industry = 'consulting'
      and city = 'Madrid'
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  '(Index Scan|Index Only Scan|Bitmap Index Scan).*(postings_active_city_posted_idx|postings_active_industry_posted_idx)',
  'postings industry + city filter under anon RLS uses partial index plan'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and industry = 'consulting'
      and city = 'Madrid'
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  'Seq Scan',
  'postings industry + city filter under anon RLS avoids Seq Scan'
);

-- 3e. Multi-filter query: level + remote
select matches(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and level = 'intern'
      and remote = true
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  '(Index Scan|Index Only Scan|Bitmap Index Scan).*(postings_active_level_posted_idx|postings_active_remote_posted_idx)',
  'postings level + remote filter under anon RLS uses partial index plan'
);
select doesnt_match(
  pg_temp.explain_text($$
    select id, source, external_id, source_url, company, title, location, city, remote, level, industry, posted_at, first_seen_at
    from public.postings
    where active = true
      and level = 'intern'
      and remote = true
    order by posted_at desc nulls last, first_seen_at desc
    limit 60
  $$),
  'Seq Scan',
  'postings level + remote filter under anon RLS avoids Seq Scan'
);

reset role;

select * from finish();
rollback;
