-- R6 (wave 4): defence in depth for public.postings. Additive: only removes privileges.
-- RLS already denies every write (the table has a select policy and nothing else), but Supabase's
-- default privileges for the public schema also grant TRUNCATE, TRIGGER and REFERENCES to anon
-- and authenticated, and TRUNCATE is not subject to RLS. PostgREST never issues TRUNCATE, so this
-- is not exploitable through the API today; it keeps it that way if a SQL-capable role is ever
-- exposed. The service role (the daily pipeline) keeps all of its privileges.
revoke insert, update, delete, truncate, references, trigger
  on public.postings from anon, authenticated;
