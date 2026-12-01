# Security and privacy audit (R6, wave 4)

Scope: headers and CSP, row-level security, BYOK network behaviour, export and deletion,
logging. Reviewed on 2026-11-29 against the code on `main` at `6249489`.
Severity: **P0** broken or unsafe, **P1** wrong or confusing, **P2** polish.

## What was done

- **Headers** (`next.config.mjs`): CSP, `Strict-Transport-Security`, `X-Content-Type-Options`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone,
  geolocation, payment, usb off), `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`.
  Asserted on five page types by `e2e/security.spec.ts`.
- **CSP**: one policy per response. `connect-src` is `'self'` plus the three BYOK provider hosts
  (the spec fails if it drifts from `PROVIDERS`). `'wasm-unsafe-eval'` on every page (it allows
  WebAssembly compilation only, not `eval()`): a client-side navigation keeps the CSP of the page it
  started from, so scoping it to `/encaje` and `/cv` broke the engine when they were reached by a
  link. The spec compiles a module on four pages and clicks through to both tools.
  `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, no
  remote scripts, images or fonts. `upgrade-insecure-requests` ships only on Vercel (it would
  break the http test server). The spec visits every sitemap route plus `/empezar`, `/contribuir`,
  `/entrar`, `/cuenta`, `/alertas/baja` and the 404, and fails on any CSP violation; the other 200+
  e2e tests pass with the CSP on. A probe confirmed the detector sees a real violation.
- **RLS tests**: `supabase/tests/database/rls.test.sql` (pgTAP) and a new CI job `supabase-rls`
  (`supabase start`, `db reset`, `test db`, plus the existing vitest suite
  `src/lib/supabase/rls.test.ts` against the same database). Covers all six tables, see below.
- **BYOK**: for each of Gemini, Anthropic and OpenAI the spec checks the key leaves only to that
  provider's host, in a header, with no cookie and no referrer; never in a URL or body; no other
  host is contacted; our origin sees no write; the key lives only in `sessionStorage`
  `path.byok.key.<id>` (not `localStorage`, cookies or console).
- **Export and deletion**: found and fixed a gap (P0 for GDPR, below); a unit test now derives
  the list of user tables from the migrations.
- **Logs**: nothing logs an email, token, key or request body (below).

## Findings

### P0

1. **`/cuenta/exportar` omitted `alert_subscriptions`** (art. 20 portability).
   `src/app/(account)/cuenta/exportar/route.ts:11`. The download listed profile, consents, saved
   items and applications only; the alert preferences (and the unsubscribe token) were missing.
   **Fixed**: added the table. New guard `src/lib/supabase/export.test.ts` reads
   `supabase/migrations`, finds every `public` table referencing `auth.users`, and fails if any
   lacks `on delete cascade` or is absent from the export route. Note: this file is outside the
   folders R6 owns, kept in its own commit so it can be dropped or moved.

### P1

2. **CSP keeps `'unsafe-inline'` for scripts** (`next.config.mjs`). A nonce makes every page
   dynamic: no CDN cache, one function run per view, no static `generateStaticParams` guides.
   That breaks the zero-cost rule for a content site, and the Next 16 guide says so too. Next's
   inline flight scripts (`self.__next_f.push(...)`) differ per page, so they cannot be hashed by
   hand. What the CSP still stops: key or CV exfiltration to any host not listed (`connect-src`,
   `img-src`, `form-action`), framing, `<base>` and plugin tricks. What it does not stop: an
   injected inline script running (there is no user-generated HTML today: MDX is ours, React
   escapes, no `dangerouslySetInnerHTML` except the static theme script). The key sits in
   `sessionStorage`, so an XSS bug would read it but could not send it anywhere but the three
   providers. **Not fixed**; revisit with `experimental.sri` (hash CSP, keeps static rendering)
   when it leaves experimental, or if a page ever renders user content.
3. **Unsubscribe is a GET with a side effect** (`src/app/(public)/alertas/baja/page.tsx:17`).
   Mail scanners that pre-fetch links (Outlook Safe Links, some antivirus) would switch alerts
   off without a click. Fix: show a button that POSTs (server action) instead of calling the RPC
   on render; keep `List-Unsubscribe-Post` one-click for mail clients. Not in an owned folder.

### P2

4. **`public.postings` keeps default TRUNCATE/TRIGGER/REFERENCES for `anon` and `authenticated`**
   (`supabase/migrations/20261127120000_postings.sql`). RLS blocks insert, update and delete, but
   TRUNCATE is not subject to RLS and Supabase's default privileges grant it. PostgREST never
   issues it, so it is not exploitable through the API. **Migration written, not applied:**
   `20261129090000_postings_revoke_writes.sql` (revoke only). The pgTAP file asserts it.
5. **`src/middleware.ts` uses the deprecated name**; Next 16 calls it `proxy` (build prints
   "Proxy (Middleware)"). Rename to `src/proxy.ts` with `export function proxy` when convenient.
   Not needed for the CSP (static headers), so left alone.
6. **`cw-alerts --preview` prints a real digest** (with its unsubscribe link) to stdout when
   Supabase credentials are set (`crates/cw-alerts/src/main.rs:117`). The workflow never passes
   `--preview`; keep it that way (public Actions log), or make `--preview` demo-data only.
7. **`emailRedirectTo` is built from the request's `Origin`/`Host` header**
   (`src/app/(account)/entrar/actions.ts:39`). Supabase only honours URLs in its redirect
   allowlist, so a forged header cannot send the link elsewhere. Use `SITE_URL` when set.
8. Supabase is only called from the server, so it is not in `connect-src`. If a browser client
   (realtime, client-side auth) is added, add `NEXT_PUBLIC_SUPABASE_URL` to `connect-src` in
   `next.config.mjs` and to the expected list in `e2e/security.spec.ts`.

## RLS coverage (all six tables, all four migrations)

| Table                 | anon                 | user A vs B                                     | Other checks                                                 |
| --------------------- | -------------------- | ----------------------------------------------- | ------------------------------------------------------------ |
| `profiles`            | no privilege         | cannot read or update B; no insert/delete       | trigger-created only                                         |
| `consents`            | no privilege         | cannot read B; cannot insert for B; append-only | no update/delete grant                                       |
| `saved_items`         | no privilege         | cannot read, update, delete B; no insert for B  |                                                              |
| `applications`        | no privilege         | cannot read, update, delete B; no insert for B  | own insert works                                             |
| `alert_subscriptions` | no privilege         | cannot read, update, delete or create for B     | needs own opt-in consent; `last_sent_at`, token not writable |
| `postings`            | reads live rows only | same as anon; no write                          | updates and deletes leave rows untouched                     |

Plus: `unsubscribe_alerts` works for anon with the right token only; `alert_recipients` and
`delete_my_account` refuse anon (and `alert_recipients` refuses signed-in users);
`delete_my_account` removes A from every table and leaves B alone; a guardrail test fails if any
future table in `public` lacks RLS.

**Not run locally**: this machine has no Docker, so the pgTAP file and the CI job were written
but never executed. First CI run of `supabase-rls` is the real test; expect to fix small SQL or
CLI details there.

## Logging review

Server code logs once: `src/app/(account)/entrar/actions.ts:52`, `{ status, code }` of a failed
magic link, no email. No other `console.*` in `src/`. The Rust jobs print counts and error text
only; `cw-alerts` has a test that error output carries no address or key
(`crates/cw-alerts/src/run.rs`, test around line 200). Vercel request logs record the path and
query: `/alertas/baja?token=…` carries the unsubscribe token, which can only switch alerts off.
`Referrer-Policy` now stops it leaking to other sites.
