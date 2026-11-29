# R2 live verification: handover

- Branch `claude/ws4-r2-live-25b7c6`. Added `e2e/live.spec.ts`, `docs/audit/live.md`, this file. No app code touched.
- **Blocker:** `https://path-ten-theta.vercel.app` returns `404 DEPLOYMENT_NOT_FOUND` for every path
  (Vercel: no deployment behind the alias). Part A could not run against production.
- Pablo must restore the alias or find the real production domain in Vercel, then run:
  `$env:LIVE_URL="<domain>"; npx playwright test e2e/live.spec.ts`
- If the domain changed: update Supabase Site URL + redirect (`<domain>/auth/callback`), Vercel
  `NEXT_PUBLIC_SITE_URL`, and the fallback in `src/app/robots.ts` / `sitemap.ts`.
- The spec was validated against a local `next start` on :4600 (no database): 31 pass; the two
  failures (`/ofertas` cards, `/encaje` ranked list) need postings from Supabase, as expected.
- Spec skips without `LIVE_URL`, so CI stays offline. It only sends GET requests and never
  types into the sign-in form.
- Part B (15 checks, signed in with a real email) is in `docs/audit/live.md`; run it only after Part A is green.
- Minor: account-deletion copy omits candidaturas and avisos (P2, `cuenta/page.tsx`).
