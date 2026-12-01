# Handover nav0 C1: CI `supabase-rls` green

PR (draft, not merged): https://github.com/pceba/path/pull/2 · branch `nav0-c1-rls`.
**Green CI run: 46573471221** (check, wasm, rust, supabase-rls all success; axe step 12 passed).

## What changed

- `e2e/a11y-signed-in.spec.ts`: `/cuenta/encaje` now asserts the redirect to `/encaje` (page is
  gone; `/encaje` is covered by `a11y.spec.ts`). Header comment says to run with `--workers=1`.
- `.github/workflows/ci.yml` (`supabase-rls` only): the spec runs with `--workers=1`.
- `docs/notes/ci-red-2026-11.md`: addendum with causes and fixes.

## Findings

- Run 46452977799 had 9 passed, 2 failed: the `/cuenta/encaje` URL (both projects) and one
  `invalid_credentials` (two workers resetting the same users' password in `beforeAll`).
- `/cuenta`, `/cuenta/alertas`, `/cuenta/exportar` were fine once the seed fix was in: cookie
  format, build-time env and seed need no change. The "did not render" reports predate the seed fix.
- No axe assertion was weakened; no product bug found.

## Open / requests

- Dead folder `src/app/(account)/cuenta/encaje` (if it still exists) is for the owning stream to delete.
- Optional: protect `main` with required checks now that all jobs are green (Pablo said not for now).

## Checks run

`npm run typecheck && npm run lint && npm run format:check` before the push; CI is the only bench
for `supabase-rls` (no Docker locally).
