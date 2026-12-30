-- Restrict public.practice_requests updates to valid status transitions on pending rows.
-- Replaces table-wide UPDATE grant with column-level UPDATE (status), adds a BEFORE UPDATE
-- guard trigger that enforces column immutability, pending-only role-specific transitions,
-- and automatic updated_at maintenance, and tightens practice_requests_update_participant.

-- ---------------------------------------------------------------------------------------------
-- 1. Replace table-wide UPDATE grant with column-level UPDATE (status)
-- ---------------------------------------------------------------------------------------------
revoke update on table public.practice_requests from public, anon, authenticated;
grant update (status) on table public.practice_requests to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. BEFORE UPDATE guard trigger (immutability, state transitions, updated_at)
-- ---------------------------------------------------------------------------------------------
create or replace function public.guard_practice_requests_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  if current_user in ('anon', 'authenticated') then
    if new.id is distinct from old.id
       or new.from_user_id is distinct from old.from_user_id
       or new.to_user_id is distinct from old.to_user_id
       or new.message is distinct from old.message
       or new.created_at is distinct from old.created_at then
      raise exception 'Only status may be updated on practice_requests'
        using errcode = '42501';
    end if;

    if old.status <> 'pending' then
      raise exception 'Only pending practice_requests can be updated'
        using errcode = '42501';
    end if;

    v_uid := auth.uid();

    if v_uid is null then
      raise exception 'Authenticated user required to update practice_requests'
        using errcode = '42501';
    end if;

    if not (
      (old.from_user_id = v_uid and new.status = 'cancelled')
      or (old.to_user_id = v_uid and new.status in ('accepted', 'declined'))
    ) then
      raise exception 'Invalid practice_requests status transition'
        using errcode = '42501';
    end if;
  end if;

  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.guard_practice_requests_update()
  from public, anon, authenticated;

drop trigger if exists practice_requests_guard_update on public.practice_requests;
create trigger practice_requests_guard_update
  before update on public.practice_requests
  for each row execute function public.guard_practice_requests_update();

-- ---------------------------------------------------------------------------------------------
-- 3. Tighten practice_requests_update_participant RLS policy
-- ---------------------------------------------------------------------------------------------
drop policy if exists practice_requests_update_participant on public.practice_requests;

create policy practice_requests_update_participant
  on public.practice_requests
  for update
  to authenticated
  using (
    public.is_adult_declared()
    and status = 'pending'
    and (from_user_id = (select auth.uid()) or to_user_id = (select auth.uid()))
  )
  with check (
    public.is_adult_declared()
    and (
      (from_user_id = (select auth.uid()) and status = 'cancelled')
      or (to_user_id = (select auth.uid()) and status in ('accepted', 'declined'))
    )
  );
