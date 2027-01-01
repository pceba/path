-- Additive primary contact fields for personal application tracking.
-- Same shape and limits as src/lib/tracker (types.ts / validate.ts): keep both in sync.
alter table public.applications
  add column contact_name text check (
    contact_name is null
    or (char_length(btrim(contact_name)) > 0 and char_length(contact_name) <= 120)
  ),
  add column contact_role text check (
    contact_role is null
    or (char_length(btrim(contact_role)) > 0 and char_length(contact_role) <= 80)
  ),
  add column contact_url_or_email text check (
    contact_url_or_email is null
    or (
      char_length(contact_url_or_email) <= 254
      and (
        contact_url_or_email ~* '^https://[^/\s]+\S*$'
        or contact_url_or_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
      )
    )
  );
