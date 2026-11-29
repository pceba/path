# I5 security leftovers: handover

Branch `claude/w5b-i5-security-c1e359` (not pushed). Report inputs: `docs/audit/security.md` (R6).

- `/alertas/baja`: GET only shows a confirm page; the unsubscribe is a POST server action
  (`actions.ts`, Next checks Origin), then redirects to `?listo=1` (no token in the URL). A missing or
  malformed token gets a neutral "enlace no válido" page. Token never logged.
- `Referrer-Policy: no-referrer` on `/alertas/baja` (own header source in `next.config.mjs`, disjoint
  from the other two so there is still exactly one CSP) plus `metadata.referrer`.
- `src/middleware.ts` → `src/proxy.ts` (`export function proxy`); build shows "Proxy (Middleware)", no
  deprecation. Same matcher `/cuenta/:path*`.
- CSP: kept static with `'unsafe-inline'`, no nonce (ADR-006 in `docs/decisions.md`: nonce = every page
  dynamic, `experimental.sri` is I1's area and does not cover inline scripts). Nothing changed in CSP.
- `alerts.yml`: new "Email guard" step; real send only if variable `ALERTS_LIVE == "true"` AND all
  secrets AND not `dry_run`. Header comment explains it. **Pablo sets `ALERTS_LIVE` once Resend is Verified.**
- Specs: `e2e/alertas.spec.ts` (GET no side effect, POST flow, bad token, foreign-Origin POST rejected),
  `e2e/security.spec.ts` (no-referrer header). Ran with `BASE_URL=:4500`: alertas, security, account,
  encaje-public green (47 passed, 3 dev-only skips).

Requests outside owned files:

- `crates/cw-alerts/src/resend.rs:47`: add `List-Unsubscribe-Post: List-Unsubscribe=One-Click`? Not yet: our
  POST is a server action (opaque id), not a plain endpoint, so one-click RFC 8058 needs a `route.ts`
  (cannot sit beside `page.tsx`; use `/alertas/baja/unsubscribe`). Do it in a later stream.
- Stale mentions of `src/middleware.ts`: `src/app/(account)/README.md:5`, `docs/ownership.md:26`.
- Undone: `cw-alerts --preview` real-data guard (R6 #6), `emailRedirectTo` origin (R6 #7).
