# Handover adv1 G: save postings and see them in Mi cuenta

Branch `claude/adv1-g-save-postings-cbfdb2`, not pushed. Specs ran on 5920 (fixture postings): `ofertas` + `account` 40 passed, 2 skipped (desktop and mobile-375); lint, typecheck, unit tests (444), prettier clean.

- **Signed in:** «Guardar oferta» writes `saved_items` (`kind='posting'`, `ref` = posting URL, `data` = `{title, company}`) through `src/lib/saved/actions.ts`. Company is kept besides the title because «Añadir a candidaturas» needs a firm; no description, no notes. Cap 300 per account; saving twice is a no-op.
- **Signed out:** same row shape in `localStorage` (`path.saved.v1`). After sign-in a banner («Pasarlas a mi cuenta» / «Descartarlas») on `/ofertas` and `/cuenta/guardados` imports once (`on conflict do nothing`, deduped) and clears the browser copy only after the server confirms.
- **UI:** save button with saved state on comfortable, compact and dialog; `?guardadas=1` «Solo guardadas» chip (client side, so it also works signed out; it only sees postings in the loaded list, the empty state says where the rest lives); new `/cuenta/guardados` (list, «Quitar», «Añadir a candidaturas») and a «Guardadas» card in `/cuenta`.
- **Export / delete:** already covered (`select *` on `saved_items`; `on delete cascade`), guarded by `src/lib/supabase/export.test.ts`. Only the deletion copy now says «ofertas guardadas».
- **Migration `20261202120000_saved_items_ref_500.sql`:** `ref` limit 200 to 500 (Adzuna links pass 200). Same cap as `applications.url`.

## SQL and specs I could not run (no Docker)

- The migration (drops and re-adds `saved_items_ref_check`, assumes Postgres' default constraint name) and the four new pgTAP checks in `supabase/tests/database/rls.test.sql` (500/501 chars, duplicate, `on conflict do nothing`): first run is CI `supabase-rls`.
- The signed-in specs added to `e2e/a11y-signed-in.spec.ts` (card, list, empty, remove, add to candidaturas, import, export; each seeds its own rows): need `SUPABASE_E2E=1`, so CI only. Not covered anywhere: the `/ofertas` signed-in click itself (CI has no postings rows); `savePosting` shares its insert path with the import test.

## For the orchestrator

- `/cuenta/guardados` is `noindex` behind the proxy: no `sitemap.ts` entry; `a11y-signed-in` covers it, `live.spec` cannot.
- Not mine, optional: `supabase/README.md` could mention `saved_items.ref` up to 500; the build log shows `/cuenta/guardados` as `○` only because the sandbox build has no Supabase env (same as `/cuenta/practica`).
