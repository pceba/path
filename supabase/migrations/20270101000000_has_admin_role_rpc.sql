-- Allow signed-in users at aal1 (before completing MFA) to verify whether they hold
-- a row in public.admin_roles without exposing role details or relaxing aal2 RLS.
create or replace function public.has_admin_role()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_roles r
    where r.user_id = auth.uid()
  );
$$;

revoke all on function public.has_admin_role() from public, anon;
grant execute on function public.has_admin_role() to authenticated, service_role;
