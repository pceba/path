# R2: live verification (2026-11-29)

Target: `https://pathcareers.app`. Spec: `e2e/live.spec.ts` (skipped unless `LIVE_URL` is
set). Run it with:

```powershell
$env:LIVE_URL = "https://pathcareers.app"; $env:BASE_URL = $env:LIVE_URL; npx playwright test e2e/live.spec.ts
```

## Part A: automated results

Production moved to **`https://pathcareers.app`** (also served at `https://www.pathcareers.app`,
same site, HTTP 200, no redirect). The old `path-ten-theta.vercel.app` alias returns
`404 DEPLOYMENT_NOT_FOUND` on every path: a Pablo-side change (alias removed in Vercel), not an
app bug. Run with:

```powershell
$env:LIVE_URL = "https://pathcareers.app"; npx playwright test e2e/live.spec.ts
```

Result against `pathcareers.app` (desktop project; the sitemap check skips mobile by design):
**16 passed, 2 failed** (the 404 check passed after a spec fix).

| #   | Check                                                    | Result                                                                                  |
| --- | -------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1   | Sitemap routes 200, no console errors, no CSP violations | PASS                                                                                    |
| 1b  | 404 page returns 404 inside the site shell               | PASS (after the spec stopped waiting for `networkidle`, see note)                       |
| 2   | Security headers + CSP shape (5 pages)                   | PASS                                                                                    |
| 3   | `robots.txt` is `Disallow: /`, pages carry `noindex`     | PASS                                                                                    |
| 4   | `/ofertas` shows posting cards, filters work             | **FAIL**: table is empty, page shows "Aún no hay ofertas" (calm, no error)              |
| 5   | `/entrar` tabs, `/cuenta*` redirect, bad callback        | PASS (all four `/cuenta*` paths, callback without code and with a bogus code)           |
| 6   | `/alertas/baja` bogus token calm, no writes              | PASS                                                                                    |
| 7   | `/encaje` WASM loads, fictional CV read and detected     | PASS up to the WASM request; **FAIL** at the ranked list, because there are no postings |

Reading the failures: 4 and 7 have the same cause. The database answers (the empty state renders,
no error), but `postings` has no rows: the ingest workflow (`.github/workflows/postings.yml`, daily
05:17 UTC, also `workflow_dispatch`) has not produced data yet or its secrets are not set. Run it
once by hand, then rerun the spec. The 404 timeout is a test artefact: the 404 page prefetches
about 78 links (`?_rsc=` requests) so the network never goes idle; the spec now waits for `load`.

Main was merged into this branch before this rerun (`authOrigin`, `SITE.url` = apex); the
spec only talks to production, so its results do not depend on the merge.

Notes on what the spec asserts, so a later failure is easy to read:

- Check 2 mirrors `e2e/security.spec.ts`, except `connect-src`: in production it may also list the
  Supabase project host, so the spec accepts `*.supabase.co` plus the three BYOK API hosts and
  forbids `*`.
- Signed-out `/cuenta*`: the middleware (`src/middleware.ts`) answers 307 to `/entrar?next=…`;
  `/auth/callback` without a code redirects to `/entrar?error=servicio`. A redirect to
  `/entrar?error=config` would mean the Supabase env vars are missing in Production.

## Bugs

| Sev    | Route                 | What                                                                                                                                                                             | Fix (owner)                                                                                         |
| ------ | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **P1** | `/ofertas`, `/encaje` | Production `postings` table is empty: no cards, nothing to rank. Not a code bug                                                                                                  | Run the `postings` workflow once (Actions → Run workflow); check its secrets (Pablo)                |
| P2     | `/cuenta`             | "Eliminar mi cuenta" copy lists account, profile, consents, saved items, but deletion also removes applications and the alert subscription (all `on delete cascade`)             | Mention candidaturas and avisos in the panel text (`src/app/(account)/cuenta/page.tsx`, WS-account) |
| P2     | www                   | `www.pathcareers.app` serves the site with 200 instead of redirecting to the apex, so two hosts carry the same pages                                                             | Redirect `www` to the apex in Vercel Domains (Pablo); harmless while noindex                        |
| Info   | domain                | Old `path-ten-theta.vercel.app` is gone; `NEXT_PUBLIC_SITE_URL`, Supabase Site URL/redirect and the fallback in `src/app/robots.ts` / `sitemap.ts` should name `pathcareers.app` | Pablo (Vercel, Supabase); code default only if desired                                              |

## Part B: signed-in checklist (about 15 minutes)

Use your own external email (not the Resend account address if possible, so you see a real
delivery). Context: custom SMTP is Supabase → Resend (EU), sender `no-responder@mail.pathcareers.app`;
the Spanish templates are the ones pasted from `docs/supabase-email-templates.md`. The Resend
domain `mail.pathcareers.app` may still be pending verification: if it is, step 3 fails by design
until Resend → Domains says Verified. Alerts: all five GitHub secrets are set, so alert mail goes
live on the next 06:17 UTC run of `alerts.yml` (do not expect a mail before that; the dry run
note on `/cuenta/alertas` may still show until `ALERTS_LIVE` is `true` on the web host). Two browsers or one normal plus one private window. Do this after Part A is green.

For each step: **Look** at what, **Good** looks like, **If it fails** where to look. Log
locations: Supabase dashboard → Authentication → Logs; Vercel → project → Logs (filter Production,
route); Resend → Emails (status per message) and Domains (must be Verified).

1. **Sign-up page.** Open `/entrar?modo=crear`.
   Good: fields email, año de nacimiento, checkbox 16+; submit stays disabled or errors without them.
   Try year 2015 first: expect the "16 años" error, no email sent.
   Fails: page error → Vercel logs.
2. **Create account.** Valid year (e.g. 2000), tick the box, submit.
   Good: "enlace enviado" screen with tips (spam, validez, mismo navegador).
   Fails: `?error=servicio` → Supabase Auth logs (SMTP error, rate limit) and Resend → Emails.
3. **Mail arrives (under 2 min).** Check inbox and spam.
   Good: sender `no-responder@mail.pathcareers.app` (not `noreply@mail.app.supabase.io`), the
   Spanish template from `docs/supabase-email-templates.md`: a new account gets "Confirma tu cuenta en Path",
   an existing one gets "Tu enlace para entrar en Path"; one button/link.
   Fails: nothing arrives → Resend Domains (verification pending/failed: DNS SPF, DKIM), Resend
   Emails (bounced/blocked), Supabase → Auth → SMTP settings (host, user, port, sender).
   Landing in spam → note it; check DKIM/SPF/DMARC pass on the message headers.
4. **Link target.** Hover the link before clicking.
   Good: host is `pathcareers.app`, path
   `/auth/callback` (full target `https://pathcareers.app/auth/callback`), or a `supabase.co/auth/v1/verify` URL that redirects there.
   Fails: `localhost` or a different host → Supabase → Authentication → URL Configuration (Site
   URL `https://pathcareers.app`, redirect `https://pathcareers.app/auth/callback`).
   4b. **Apex callback from `www`.** In a private window open `https://www.pathcareers.app/entrar`,
   request a link with the same email, and open it. Good: the link target is still
   `https://pathcareers.app/auth/callback` (the apex, via `authOrigin` in `src/lib/site.ts`), you
   end up signed in on `https://pathcareers.app/cuenta`, and the address bar never keeps `www`
   for the callback. Fails: callback on `www.` or a redirect-URL error → Supabase redirect
   allow-list (must list the apex callback) and the `emailRedirectTo` built in
   `src/app/(account)/entrar/actions.ts`.
5. **Click the link in the same browser.** Good: lands on `/cuenta` (or `/cuenta/bienvenida`
   first time) signed in. Fails: back on `/entrar?error=servicio` → link expired/used or opened in
   another browser; request a new one. Persistent → Vercel logs for `/auth/callback`.
6. **Onboarding and hub.** Complete `/cuenta/bienvenida`, then `/cuenta`.
   Good: hub cards for candidaturas, avisos, diagnóstico, calendario, datos; name saved after
   reload. Fails: save error → Vercel logs, Supabase logs (RLS errors on `profiles`).
7. **Tracker sync.** Signed out in the private window, go to `/candidaturas`, add one application
   (stored locally). Sign in again in that window (step 2–5 with the same email, "Entrar" tab).
   Good: an import prompt offers the local item; accept; it stays after reload. Open the other
   browser, sign in, open `/candidaturas`: the item appears. Move it to another stage there and
   reload the first browser: same stage. Fails: nothing imported → browser console + Supabase →
   Table editor `applications` (row exists with your `user_id`?).
8. **Alerts opt-in.** `/cuenta/alertas`, choose an industry and city, "Activar avisos".
   Good: confirmation message; Table editor `alert_subscriptions` has one row for your user,
   with an unsubscribe token. The page shows "Los envíos aún están en pruebas" while
   `ALERTS_LIVE` is not `true` (dry run: no alert mail is expected). Fails: error banner → Vercel
   logs for the server action, Supabase logs.
9. **Pause / resume.** Click pause then resume. Good: matching messages ("Avisos en pausa…",
   "Avisos reanudados") and the row's status changes.
10. **Unsubscribe link.** Copy the token from the row and open
    `/alertas/baja?token=<token>` in the private window (signed out). Good: "Listo, te hemos dado
    de baja"; row marked unsubscribed. Open it again: same calm page. Re-activate in `/cuenta/alertas`.
    Fails: "No hemos podido procesarlo" → function `unsubscribe_alerts` missing or errors in
    Supabase logs (migration not applied).
11. **Export.** Open `/cuenta/exportar` while signed in.
    Good: downloads `mis-datos.json` with keys `account` (your email), `profile`, `consents`
    (at least the 16+ consent), `saved_items`, `applications` (your item), `alert_subscription`
    (your row). Fails: 401 "No autorizado" while signed in → cookie/session problem (Vercel logs).
12. **Delete account.** `/cuenta` → "Eliminar mi cuenta", type `ELIMINAR`, confirm.
    Good: you are signed out and sent to the home or `/entrar` with a confirmation. In Supabase,
    Authentication → Users no longer lists you; `profiles`, `consents`, `applications`,
    `alert_subscriptions` have no rows for that id. Fails: error → Vercel logs; Supabase logs for
    `delete_my_account` (function missing or permission).
13. **Re-export shows nothing.** Visit `/cuenta/exportar` signed out: expect redirect to
    `/entrar`. Fails: any JSON → serious, stop and report (data not deleted).
14. **Fresh start.** Sign up again with the same email (step 1–5).
    Good: it behaves as a new account: onboarding appears again, empty tracker, no alert row, new
    user id in Supabase. Fails: old data present → cascade not working (P0, privacy).
15. **Wrap up.** Delete the second account the same way (step 12) if you do not want to keep it,
    and note in `docs/handover/r2-live.md` anything that failed with its step number.
