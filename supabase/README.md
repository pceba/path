# supabase

**Owner:** WS-C Auth + data (M1)

Migrations, policies, database tests and seed data.

Only the owning stream edits this folder. Anything else is a request in the PR description. See `docs/ownership.md`.

## Schema (M1)

`profiles`, `consents`, `saved_items`, all with RLS (own rows only). `delete_my_account()` erases the user
(cascade). Sign-up is age-gated by a trigger on `auth.users` (needs `birth_year` in user metadata).

## Who can call what

Everything in `public` is closed until a migration opens it: since `20261230180000`, new tables,
sequences and functions give nothing to `anon` or `authenticated`. So a migration that adds something the
site uses must also:

1. grant it by name (`grant select on table ... to authenticated`), and enable RLS with its policies;
2. write `revoke ... from public, anon, authenticated`, not only `from public`, when it narrows a grant:
   the roles hold their own grants, and `public` does not cover them;
3. add the function to the list in `tests/database/privileges.test.sql`, which fails on any other one.

A policy runs its functions as the caller. Before closing a function, look for it in `pg_policies` and in
the check constraints.

## Local development

Needs Docker. `npx supabase start`, then
`SUPABASE_TEST_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres npm test` runs the RLS tests
(they are skipped when the variable is unset). Hosted project: `npx supabase link` then `npx supabase db push`.
