# R2 live verification: handover

- Branch `claude/ws4-r2-live-25b7c6`. Added `e2e/live.spec.ts`, `docs/audit/live.md`, this file. No app code touched.
- Production is `https://pathcareers.app` (`www.` serves the same site). Old `path-ten-theta.vercel.app` alias is gone (Pablo-side).
- Part A on pathcareers.app: 16 pass, 2 fail. Both failures (`/ofertas` cards, `/encaje` ranked list) are one cause: the `postings` table is empty ("Aún no hay ofertas"). Run the `postings` workflow once, then rerun.
- Run: `$env:LIVE_URL="https://pathcareers.app"; $env:BASE_URL=$env:LIVE_URL; npx playwright test e2e/live.spec.ts` (set `BASE_URL` too, or Playwright starts local servers).
- Spec skips without `LIVE_URL`, only sends GET, never types into the sign-in form.
- Part B (15 signed-in steps, real email) is in `docs/audit/live.md`. Step 3 needs `mail.pathcareers.app` verified in Resend; alerts mail goes live on the next 06:17 UTC run.
- `docs/supabase-email-templates.md` was not on local main when written; the checklist refers to it by name.
- Minor: deletion copy omits candidaturas and avisos (P2); `www` does not redirect to the apex (P2).
