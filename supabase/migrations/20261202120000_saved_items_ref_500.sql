-- «Guardar oferta»: saved_items.ref now holds the posting's own link. Aggregator links (Adzuna
-- redirects) routinely pass 200 characters, so the limit moves to 500, the same cap as
-- applications.url. Nothing else changes: same unique (user_id, kind, ref), same RLS and grants,
-- and delete_my_account() still erases the rows through the user_id cascade.
alter table public.saved_items drop constraint saved_items_ref_check;
alter table public.saved_items
  add constraint saved_items_ref_check check (char_length(ref) <= 500);
