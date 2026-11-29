# PROGRESS

Last updated: 2026-11-29 (Claude Opus 5.5, orchestrator)

## Current step

Production is **https://pathcareers.app** (+ `www`; noindex). The old `path-ten-theta.vercel.app`
alias is gone (DEPLOYMENT_NOT_FOUND). Master plan `docs/plan-next.md`; orchestrator prompt
`docs/ORCHESTRATOR_PROMPT.md`; reports in `docs/audit/`; briefs `docs/briefs/w4_*`, `w5_*`.

- Wave 4 merged except R2: R1 UI audit + `docs/screenshots/v5/`, R3 code health (flaky test
  fixed, dead code gone, First Load JS 152-166 kB), R4 facts, R5 axe spec (`@axe-core/playwright`
  approved), R6 CSP/headers, pgTAP RLS + CI job `supabase-rls` (green on GitHub), GDPR export
  includes alerts, postings revoke migration applied to prod.
- Wave 5: U1 primitives (`PageHeader`, `Chip`, `FilterBar`, `Card`, `EmptyState`, `Sheet`...,
  `/dev/ui`), U2 tokens 2.0 (AA proofs `contrast.test.ts`, `docs/design/tokens.md`), U4 covers,
  icons, empty art, OG art (`/dev/art`) merged. Then U3 motion (`src/styles/motion.css`,
  `src/lib/motion/`, view transitions, count-ups), U7 polish (sources drawer, `/ofertas` density,
  kanban on `Card`, `/calendario` one notice + compact list, onboarding ring) and R2 merged
  (286 unit, 502 e2e). Still running: U5 home, U6 mobile, U8 performance (LHCI via npx approved),
  brief `docs/briefs/w5_u3_u5_u8.md`.
- R2 `docs/audit/live.md` (+ `e2e/live.spec.ts`, `LIVE_URL=https://pathcareers.app`): 16/18
  pass; `/ofertas` empty in prod although the table has 27 active rows and anon can select.
  Fix on main: `getSupabaseEnv` strips a pasted `/rest/v1`, publishable keys go in `apikey`
  only, fetch failures log their status. Verify after deploy; if still empty, read the Vercel
  log line "postings fetch failed". Part B (signed-in checklist) is Pablo's, after Resend verifies.
- Domain switch (Pablo, 2026-11-29): Name.com, Resend `mail.pathcareers.app` (EU, verification
  pending), Supabase custom SMTP + Site URL `https://pathcareers.app`, GitHub secrets incl.
  `RESEND_API_KEY`, `ALERTS_FROM`, `SITE_URL` (alerts live from the next 06:17 UTC run). Repo:
  `SITE.url` in `src/lib/site.ts` (sitemap, robots, `metadataBase`), magic-link callback always on
  the canonical origin for apex/www (`authOrigin`), Spanish auth mails in
  `docs/supabase-email-templates.md` for Pablo to paste.

## Next task

Merge U3, U5-U8 as they finish (run the full suite after each), then R2 Part B with Pablo once
Resend shows Verified, then the slow review pass and wave 6 (F1-F4).

## Open threads (Pablo)

- Paste the Spanish templates in Supabase; Vercel: redirect `www` → apex (308) for one canonical.
- Pending decisions: real firm logos vs typographic wall; contact email for `/contribuir` (needs
  a receiving inbox: Resend only sends). Domain renewal ~November 2027.
- R6 leftovers: `/alertas/baja` GET has a side effect, rename `src/middleware.ts` → `proxy.ts`,
  `'unsafe-inline'` scripts (a nonce would make pages dynamic).
- R4 requests: `/ofertas` "cada día" vs collector schedule; year-of-degree wording in
  `content/industrias/big-law/{proceso,empresas}.mdx` and Alantra row of `programas.yaml`.
- U1/U4 leftovers go to U7 (cards) and later (home OG art in U5, bento/library SVGs on `Icon`).
- R3: `RecruitingCalendar` in `industries/consulting/GuideVisuals.tsx` has no importer (unsure).
- ~25 stale worktrees in `.claude/worktrees/` + merged `claude/*` branches: ask before removing.

## Gotchas

- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu` with WinLibs `mingw64/bin` on PATH.
- `cargo test` regenerates `src/lib/generated/`; commit it. Rebuild WASM: `sh crates/cw-wasm/build.sh`.
- e2e reuses any server on :3000/:3100: run your own server and set `BASE_URL` when sessions run
  in parallel (wave 5 uses 4100-4600). `rm -rf .next` after route moves. Fresh worktrees: `npm ci`.
- `format:check` covers `docs/` including JSON in `docs/screenshots/`: prettier new files.
- Migrations: `npx supabase db push --remote --yes`; additive only without asking.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
