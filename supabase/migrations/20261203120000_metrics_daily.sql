-- Aggregate daily counters without tracking (D10).
-- Stores only (day, key, count): no user_id, no IP, no cookies, no personal data.

create table public.metrics_daily (
  day date not null default current_date,
  key text not null,
  count bigint not null default 0,
  primary key (day, key)
);

alter table public.metrics_daily enable row level security;

revoke all on table public.metrics_daily from public, anon, authenticated;

create or replace function public.bump_metric(p_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := current_date;
  v_daily_keys bigint;
begin
  if p_key is null or p_key !~ '^(page|tool|campaign):[a-z0-9/_-]{1,80}$' then
    raise exception 'invalid metric key' using errcode = '22023';
  end if;

  -- Increment an existing key for today directly (remains active even at the daily key cap).
  update public.metrics_daily
  set count = count + 1
  where day = v_today and key = p_key;

  if found then
    return;
  end if;

  -- Cap distinct keys per day to prevent unbounded cardinality abuse via the public anon key.
  select pg_catalog.count(*)
  into v_daily_keys
  from public.metrics_daily
  where day = v_today;

  if v_daily_keys >= 500 then
    return;
  end if;

  insert into public.metrics_daily (day, key, count)
  values (v_today, p_key, 1)
  on conflict (day, key) do update
    set count = public.metrics_daily.count + 1;
end;
$$;

revoke all on function public.bump_metric(text) from public;
grant execute on function public.bump_metric(text) to anon, authenticated, service_role;
