# R2: live verification (2026-11-29)

Target: `https://path-ten-theta.vercel.app`. Spec: `e2e/live.spec.ts` (skipped unless `LIVE_URL` is
set). Run it with:

```powershell
$env:LIVE_URL = "https://path-ten-theta.vercel.app"; npx playwright test e2e/live.spec.ts
```

## Part A: automated results

**Blocked: production does not answer.** Every path on `path-ten-theta.vercel.app` returns
`404` with header `x-vercel-error: DEPLOYMENT_NOT_FOUND` (checked `/`, `/cuenta`, `/auth/callback`,
`/robots.txt`, `/no-existe`, repeatedly). That is Vercel saying the alias points at no deployment:
the project was renamed or deleted, or the production deployment/alias was removed, or the
generated domain changed. Nothing in the repo can cause it. **Pablo: open the Vercel project,
copy the current production domain, and rerun the command above with it.**

| #   | Check                                             | Production | Same spec on a local `next start` (:4600, no DB) |
| --- | ------------------------------------------------- | ---------- | ------------------------------------------------ |
| 1   | Sitemap routes 200, 404 page 404, no console/CSP  | FAIL (404) | pass                                             |
| 2   | Security headers + CSP shape                      | FAIL (404) | pass                                             |
| 3   | `robots.txt` disallow all, `noindex` meta         | FAIL (404) | pass                                             |
| 4   | `/ofertas` shows posting cards, filters work      | FAIL (404) | fails: local has no Supabase (expected)          |
| 5   | `/entrar` tabs, `/cuenta*` redirect, bad callback | FAIL (404) | pass                                             |
| 6   | `/alertas/baja` bogus token calm, no writes       | FAIL (404) | pass                                             |
| 7   | `/encaje` WASM loads, fictional CV scored         | FAIL (404) | fails at ranked list only: no postings locally   |

The production column is a deployment failure, not an app failure. The local column proves the
spec itself works; the two local failures need postings from the database, which is exactly what
production should provide. After the URL is fixed, rerun; any remaining failure goes in the bug
list below.

Notes on what the spec asserts, so a later failure is easy to read:

- Check 2 mirrors `e2e/security.spec.ts`, except `connect-src`: in production it may also list the
  Supabase project host, so the spec accepts `*.supabase.co` plus the three BYOK API hosts and
  forbids `*`.
- `/cuenta*` signed-out: the middleware (`src/middleware.ts`) answers 307 to
  `/entrar?next=…`; `/auth/callback` without a code redirects to `/entrar?error=servicio`.
- Signed-out `/cuenta` can also land on `/entrar?error=config` when the Supabase env vars are
  missing in Production. If check 5 shows that, Track 0's env vars are not applied (redeploy after
  setting them).

## Bugs

| Sev    | Route     | What                                                                                                                                                                                        | Fix (owner)                                                                                         |
| ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **P0** | all       | Production domain returns `DEPLOYMENT_NOT_FOUND`                                                                                                                                            | Vercel dashboard: restore the alias or update the URL (Pablo)                                       |
| P2     | `/cuenta` | "Eliminar mi cuenta" copy lists account, profile, consents, saved items, but deletion also removes applications and the alert subscription (all `on delete cascade`)                        | Mention candidaturas and avisos in the panel text (`src/app/(account)/cuenta/page.tsx`, WS-account) |
| P2     | docs      | If the production domain changed, `NEXT_PUBLIC_SITE_URL`, the Supabase Site URL and redirect (`<domain>/auth/callback`), and the defaults in `src/app/robots.ts` / `sitemap.ts` must follow | Pablo (Supabase, Vercel); code default only if the generated domain is the new canonical            |

## Part B: signed-in checklist (about 15 minutes)

Use your own external email (not the Resend account address if possible, so you see a real
delivery). Two browsers or one normal plus one private window. Do this after Part A is green.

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
   Good: sender is your Resend domain address (not `noreply@mail.app.supabase.io`), a clear
   Spanish subject, one button/link.
   Fails: nothing arrives → Resend Domains (verification pending/failed: DNS SPF, DKIM), Resend
   Emails (bounced/blocked), Supabase → Auth → SMTP settings (host, user, port, sender).
   Landing in spam → note it; check DKIM/SPF/DMARC pass on the message headers.
4. **Link target.** Hover the link before clicking.
   Good: host is `path-ten-theta.vercel.app` (or your new domain), path
   `/auth/callback`, or a `supabase.co/auth/v1/verify` URL that redirects there.
   Fails: `localhost` or a different host → Supabase → Authentication → URL Configuration (Site
   URL, redirect allow-list).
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
