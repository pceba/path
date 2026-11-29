# Path: master plan from product beta to public launch (rewritten 2026-11-29)

The goal: turn many fast, parallel features into **one coherent, beautiful, verified product**
that a student in Spain opens every week from September to March, then launch it publicly.
Every rule in `AGENTS.md` still holds (EUR 0/month, BYOK, no scraping, no tracking without
consent, 16+, GDPR, Spanish UI, sources for every claim).

## Where we are (2026-11-29)

Production: **https://pathcareers.app** (noindex). Waves 4 and 5 are merged (see `PROGRESS.md`
for numbers). Reports in `docs/audit/` (`ui`, `code`, `facts`, `a11y`, `security`, `live`,
`perf`); design docs in `docs/design/tokens.md`; handovers in `docs/handover/`.

| Area      | What exists                                                                                                                                                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guides    | `/industrias` (map, comparison), banca de inversión, consultoría, big law (TOC, progress, sources drawer, pull quotes, seeded covers), `/preparacion`, `/recursos`                                                                                                    |
| Tools     | `/empezar`, `/diagnostico`, `/encaje` (WASM, browser-only), `/candidaturas` (kanban on `Card`, CSV, .ics, sync), `/calendario` (one notice, dates null by design), `/practica` (BYOK), `/ofertas` (27 live rows, density toggle)                                      |
| Account   | `/entrar`, `/cuenta` (hub + onboarding ring), `/cuenta/alertas`, `/cuenta/exportar`, `/alertas/baja`                                                                                                                                                                  |
| System    | U1 primitives (`src/components/ui/`, gallery `/dev/ui`), tokens 2.0 with AA proofs, art + icons (`/dev/art`), motion (`src/styles/motion.css`, view transitions), mobile bottom bar + sheets, CSP/headers, RLS pgTAP in CI, bundle budget + Lighthouse CI, axe in e2e |
| Home      | live read-only renders with fictional data, "Prueba Encaje aquí" (WASM on click), four-step tour                                                                                                                                                                      |
| Community | `/contribuir` + GitHub issue templates                                                                                                                                                                                                                                |

## Principles for every wave

1. **Consolidate before you add.** Wave 5b closes the integration debt before wave 6 adds surface.
2. **One visual language.** Primitives in `src/components/ui/` only; pages compose, never restyle.
3. **Verify in production**, not only in e2e: `LIVE_URL=https://pathcareers.app npx playwright test e2e/live.spec.ts`
   after each wave.
4. **Small owned slices**, up to 7 parallel sessions, briefs with decisions, merge routine.
5. **Cheap reviews**: every merged wave gets a slow review pass by a simpler model, findings in
   `docs/audit/`.
6. **Quality bar**: Lighthouse mobile ≥ 95 performance, 100 a11y/best practices on every key route;
   axe clean including open states; 44 px targets; AA in both themes; no CLS > 0.1.

## Pablo's queue (not for sessions)

1. Resend shows Verified for `mail.pathcareers.app` → run R2 Part B (`docs/audit/live.md`).
2. Paste the Spanish auth templates (`docs/supabase-email-templates.md`) in Supabase.
3. Vercel Domains: `www.pathcareers.app` → 308 to the apex.
4. Decisions: real firm logos (official press kits) vs the typographic wall; contact inbox for
   `/contribuir` (Resend only sends: a free forwarding inbox is needed); OK to delete the files
   listed in 5b-I7.

## Wave 5b: integration, fixes, quality bar

**Status 2026-11-29:** I0-I6 done and deployed (`9945aa9`, live smoke 35/35; handovers
`docs/handover/i*.md`). LHCI performance stays `warn` (seven routes 90-94). I7 waits for Pablo.

| ID  | Task                                                                                                                                                                                                                                                                                                                                                                                                                         | Owner folders (suggested)                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| I0  | **First, data-path bugs (CI has no postings)**: live spec `/encaje loads the WASM and scores the fictional CV` fails in prod: with the 27 real postings the "Por qué aparece aquí" list never shows; find why (ranking empty, markup changed in U1/U7, or postings fetch from the browser) and add a CI fixture of postings (seed in `supabase/seed.sql` or a mocked PostgREST route) so data paths are tested before deploy | `src/components/match/`, `e2e/`, `supabase/seed.sql`                                         |
| I1  | **Performance to ≥ 95**: `/candidaturas` reserves board height on the server (CLS 0.28, TBT 780 ms), home LCP (3.5 s), try `experimental.inlineCss`, modern `browserslist` (~13 kB polyfills), then turn LHCI performance from `warn` to `error`; numbers in `docs/audit/perf.md`                                                                                                                                            | `src/components/tracker/`, `next.config.mjs` (perf keys only), `package.json` (browserslist) |
| I2  | **Shell integration**: root layout `viewportFit: "cover"`, light/dark `themeColor`, `appleWebApp`; Toast above the bottom bar (`--bottom-inset`); wire `StickyActions` on `/candidaturas` (add) and `/practica` (send); `SourcesDisclosure` on the shared `Sheet`; audit z-index stacking of bar, toast, palette, sheet                                                                                                      | `src/app/layout.tsx`, `src/components/ui/`, the two page shells                              |
| I3  | **Accessibility, deeper**: axe on open states (menus, palette, dialogs, sheets, drawer, bottom bar) and on signed-in pages with a seeded local Supabase session (`supabase start`); screen-reader pass of tour, TryFit and kanban; reduced-motion audit of U3/U5                                                                                                                                                             | `e2e/a11y*.spec.ts`, attribute-only fixes                                                    |
| I4  | **Visual regression + review**: Playwright screenshot tests for ~12 key routes × 375/1280 × light/dark (`toHaveScreenshot`, committed baselines), fresh `docs/screenshots/v6/`, then a slow review pass (cheap model) writing `docs/audit/ui-v6.md`                                                                                                                                                                          | `e2e/visual.spec.ts`, `docs/`                                                                |
| I5  | **Security leftovers**: `/alertas/baja` GET shows a confirm, POST unsubscribes (no side effect on GET); rename `src/middleware.ts` → `src/proxy.ts` per Next 16 docs; decide nonce CSP vs static (document); `alerts.yml` dry-run guard while Resend is unverified                                                                                                                                                           | `src/app/(public)/alertas/`, `src/middleware.ts`, `next.config.mjs` (headers), `.github/`    |
| I6  | **Copy and facts**: one Spanish microcopy pass (tú, direct, no hype) across tools and empty states; `/cuenta` delete text lists candidaturas and avisos (R2 P2); `/ofertas` "cada día" matches the collector schedule (R4); report year-of-degree wording in `content/` for the content owner                                                                                                                                | UI copy files only, never `content/`                                                         |
| I7  | **Cleanup (after Pablo's OK)**: delete `marketing/{ProductShowcase,Mockups}.tsx` + CSS, `RecruitingCalendar`; move bento/library/header SVGs to `Icon`; light OG variant; postings workflow schedule check (no 2026-11-29 run seen); stale worktrees and merged `claude/*` branches                                                                                                                                          | as listed                                                                                    |

## Wave 6: product depth (what makes a student come back weekly)

**Status 2026-11-30:** F1-F4 and P1 (polish + I7 leftovers) merged and deployed (`684e282`, live
smoke 35/35; handovers `docs/handover/{f1-week,f2-encaje,f3-cv,f4-practice,p1-polish}.md`). I7
done. Next: F5-F9 (`docs/briefs/w6_f5_f9.md`; F9 without web push).

| ID  | Feature                                                                                                                                                                              | Notes                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| F1  | **Mi semana**: a weekly plan built from the tracker (next steps), calendar windows and onboarding gaps; one "next best action" card on `/cuenta` and home when returning             | local first, synced when signed in |
| F2  | **Encaje 2.0**: skill gaps per industry → links to `/recursos` and `/preparacion`; profile versions; explain each ranking reason                                                     | browser-only, WASM                 |
| F3  | **CV review with your key (BYOK)**: section-by-section feedback against the industry's expectations; CV never leaves the browser except to the user's chosen provider                | reuse `src/lib/byok/`              |
| F4  | **Practice 2.0**: history in the browser, rubric scores over time, more case types (market sizing, profitability, M&A), voice mode with the Web Speech API (free, in-browser), timer | BYOK                               |
| F5  | **Outreach kit**: networking email and LinkedIn message templates by industry and stage, with a BYOK "personalise" button; coffee-chat question bank                                 | no sending from Path               |
| F6  | **Interview question bank**: curated, sourced questions per industry and stage, flashcards with spaced repetition in localStorage                                                    | content-light, sourced             |
| F7  | **Calendar alerts**: "Avísame cuando abra" per programme (alerts pipeline), `.ics` subscription feed per industry                                                                    | Resend                             |
| F8  | **Postings 2.0**: Adzuna (Spanish coverage), explanation per match, "guardar búsqueda" → alert, expired-posting handling                                                             | official APIs only                 |
| F9  | **PWA**: installable, offline guides and tracker, optional web push for alerts (VAPID, free, explicit consent)                                                                       | consent first                      |
| F10 | **Mentors (later, 18+)**: design only this batch: safeguarding, moderation, consent flows; no build until reviewed                                                                   | rule 5                             |

UX bar for wave 6: every feature answers "what do I do next?" in one screen, works signed out
first, has a designed empty state, a 375 px layout that needs no zoom, and a one-line "why" for
any number it shows.

## Wave 7: content system and experts

- `/revision` (internal, dev or signed-in maintainer only): pages by `next_review`, reviewer
  status, missing sources; GitHub issue links.
- MDX component kit for authors (callout, comparison row, timeline, source cite) with docs in
  `docs/contributing-content.md`.
- Recruit reviewers via `/contribuir`; then PE, data science and AI guides, each with a named
  reviewer. Content sessions resume only then.

## Wave 8: public launch

Trademark check for "Path" (OEPM/EUIPO); real legal texts (privacy/GDPR, terms, cookies, aviso
legal) reviewed by a human; accessibility statement; `NEXT_PUBLIC_INDEXABLE=true`; Search Console;
security headers verified live; Supabase backups/export (free tier limits documented); status
checks via GitHub Actions; launch page and share cards; outreach kit for university associations.
Metrics without tracking: aggregate DB counts and GitHub stars; analytics only with consent and
only free/self-hostable. Domain renewal: ~November 2027 (Name.com, Student Pack year).

## Suggested order

Now: wave 6 second half (F5-F9) → live smoke test → review pass.
Then: small polish batch from the open threads in `PROGRESS.md`; wave 7 when reviewers exist; wave 8 when Pablo
decides to launch.
