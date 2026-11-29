# R6 security and privacy: handover

Branch `claude/ws4-r6-security-4de044`. Full report: `docs/audit/security.md`.

- Headers and a static CSP in `next.config.mjs` (no nonce on purpose: it would make every page
  dynamic; `'unsafe-inline'` for scripts is the known residual, report P1 #2).
- `e2e/security.spec.ts`: headers, CSP shape, WASM only on `/encaje`, no CSP violation on every
  sitemap route plus account/sign-in/404, BYOK key flow for all three providers.
- `supabase/tests/database/rls.test.sql` (pgTAP) + CI job `supabase-rls`. **Never run locally (no
  Docker here)**: if the first CI run fails, suspect SQL or CLI detail, not the policies.
- Outside owned folders: `src/app/(account)/cuenta/exportar/route.ts` (added the missing
  `alert_subscriptions` to the GDPR export) in its own commit, plus its guard test
  `src/lib/supabase/export.test.ts`.
- **Migration to apply (not applied):** `supabase/migrations/20261129090000_postings_revoke_writes.sql`
  (revokes write/TRUNCATE privileges on `postings` from anon and authenticated; pgTAP asserts it).
- Undone, needs an owner: unsubscribe GET with side effect (`/alertas/baja`), rename
  `src/middleware.ts` to `proxy.ts`, `cw-alerts --preview` with real data, `SITE_URL` for
  `emailRedirectTo`.
- Gotcha: other worktrees keep `next start` on :3000/:3100. I ran the suite with
  `BASE_URL=http://localhost:3200` against my own server, and the dev-server specs
  (`encaje*.spec.ts`) against my own `next dev` on another port: all green.
