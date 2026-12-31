-- Enforce recipient eligibility on public.practice_requests inserts at the PostgreSQL RLS layer.
--
-- Previously, practice_requests_insert_sender verified only the sender's identity, pending status,
-- and 18+ adult declaration. Any authenticated declared adult could insert a request targeting an
-- inactive, moderated (hidden/removed), non-opted-in, undeclared, or underage account.

-- ---------------------------------------------------------------------------------------------
-- 1. Helper checking whether a target user has an active, visible, 18+-declared practice profile
-- ---------------------------------------------------------------------------------------------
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
    where pp.user_id = target_user_id
      and pp.active = true
      and pp.status = 'visible'
      and p.adult_declared_at is not null
      and extract(year from now())::integer - p.birth_year >= 18
  );
$$;

revoke all on function public.is_eligible_practice_recipient(uuid) from public, anon;
grant execute on function public.is_eligible_practice_recipient(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- 2. Tighten practice_requests_insert_sender to require an eligible recipient
-- ---------------------------------------------------------------------------------------------
drop policy if exists practice_requests_insert_sender on public.practice_requests;

create policy practice_requests_insert_sender
  on public.practice_requests
  for insert
  to authenticated
  with check (
    from_user_id = (select auth.uid())
    and status = 'pending'
    and (select public.is_adult_declared())
    and public.is_eligible_practice_recipient(to_user_id)
  );
