-- Gate direct PostgREST RPC calls to public.is_eligible_practice_recipient(uuid)
-- behind the `peer_practice` feature flag and 18+ adult declaration.
--
-- Previously, public.is_eligible_practice_recipient(uuid) ran as SECURITY DEFINER with
-- EXECUTE granted to authenticated without checking public.is_feature_enabled('peer_practice')
-- or public.is_adult_declared(), allowing minors, undeclared adults, or callers while
-- peer_practice is disabled to probe target user eligibility directly via RPC.

create or replace function public.is_eligible_practice_recipient(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.practice_profiles pp
    join public.profiles p on p.id = pp.user_id
    where public.is_feature_enabled('peer_practice')
      and public.is_adult_declared()
      and pp.user_id = target_user_id
      and pp.active = true
      and pp.status = 'visible'
      and p.adult_declared_at is not null
      and extract(year from now())::integer - p.birth_year >= 18
  );
$$;

revoke all on function public.is_eligible_practice_recipient(uuid) from public, anon;
grant execute on function public.is_eligible_practice_recipient(uuid) to authenticated, service_role;
