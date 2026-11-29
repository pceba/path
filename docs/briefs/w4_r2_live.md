# Brief R2: live verification in production (wave 4, after Track 0)

Read the common rules at the top of `docs/briefs/w4_audit.md`, then this. Target:
https://path-ten-theta.vercel.app (production, noindex). Pablo finished Track 0 on 2026-11-29:
Supabase Site URL + redirect, custom SMTP via Resend, Vercel Production env vars. The Resend
sender domain may still be verifying.

Owned: `docs/audit/live.md`, `docs/handover/r2-live.md`, `e2e/live.spec.ts` (new; runs only
when `LIVE_URL` is set, skipped otherwise, so CI stays offline). No app code changes: report
bugs with route, steps, expected, actual and a proposed fix (owner folder). Never sign in, never
create accounts, never submit a real email address, never read or print keys or `.env*`.

## Part A: automated, no account (you run it)

`LIVE_URL=https://path-ten-theta.vercel.app npx playwright test e2e/live.spec.ts`:

1. Every sitemap route returns 200 (404 page returns 404), no console errors, no CSP violations.
2. Security headers present in production (same set `e2e/security.spec.ts` asserts locally).
3. `robots.txt` disallows all and pages carry `noindex` (`NEXT_PUBLIC_INDEXABLE` unset).
4. `/ofertas` renders rows from the database (at least one posting card), filters work.
5. `/entrar` renders both tabs; `/cuenta` and `/cuenta/*` redirect signed-out users to
   `/entrar`; `/auth/callback` without a code fails gracefully (no stack trace).
6. `/alertas/baja` with a bogus token shows the calm error state and changes nothing.
7. `/encaje` loads the WASM in production and scores the fictional CV fixture.

## Part B: signed-in checklist (Pablo runs it, you write it)

A numbered checklist in `docs/audit/live.md` Pablo can tick in 15 minutes with his own external
email: sign-up (16+ birth year, consent), magic link arrives (sender, subject, link target is
`/auth/callback` on the production host), `/cuenta` hub, tracker sync (add locally while signed
out, sign in, import prompt, appears on a second browser), alerts opt-in on `/cuenta/alertas`
(row created; alerts mail is dry run until `ALERTS_LIVE=true`), `/alertas/baja` from the link,
`/cuenta/exportar` JSON contains accounts, applications and alert subscriptions, account
deletion removes everything (re-export shows nothing; sign-in creates a fresh account). For each
step: what to look at, what "good" is, and where to look when it fails (Supabase Auth logs,
Vercel function logs, Resend dashboard).

Final message: branch, commits, Part A results (pass/fail per check), bugs found by severity.
