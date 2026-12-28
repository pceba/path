# PROGRESS

Last updated: 2026-12-28 (Active learning studio, 7/7 simulators, gym 2.0, and `/estudio` complete)

## Current step

Branch `feat/active-learning-studio-and-simulators` (4 parallel tracks merged + bundle-split + full verification green: 677/677 unit tests, 161/161 static build, 50/50 routes <= 200 kB gzip max 198.8 kB, WASM stamp + sponsorships OK, Playwright 1050 passed + re-runs 87/87 and 96/96 green):

- **Track 1 (7/7 interactive industry simulators):** added bespoke simulators with live inline SVGs and zero `<img>` tags for Banca de inversión (`ValuationSimulator`), Private Equity (`LboSimulator` + sensitivity sliders), Emprendimiento (`StartupMetricsSimulator` + Cap Table bar), Big Law (`DueDiligenceSimulator` + risk matrix), IA (`RagArchitectureSimulator` + pipeline SVG) and Data Science (`AbTestSqlSimulator` + guardrail chart), plus local completion store (`path:exercise-done.v1`) wired into Consultoría (`CaseSimulator`). Lazy-loaded via `SimulatorMount`.
- **Track 2 (Active learning reading workbench):** `StudyToolbar` (`A/A+`, `Foco` with `Escape`, local notes/bookmarks `.md`), `ChapterShell` (`Alt+←/→`), 28 MDX-verified `ChapterQuickCheck` recall cards (server-filtered), `RailProgress` + mobile sheet read checkmarks, and `.sheet` study UI for `/preparacion/guias/[guia]`.
- **Track 3 (Training Gym 2.0 & 7/7 prep):** 42 Leitner SRS flashcards (`FlashcardDrill`), `MathDrill 2.0` (difficulty tiers, local record, copy result), `ExhibitDrill` expanded to 10 exhibits, 9 AI Practice modes covering 7/7 industries + pre-BYOK sample feedback preview (lazy-loaded), and 7/7 Question Bank with zero-AI 2-min `QuestionRehearsal` (hidden in print).
- **Track 4 (`/estudio` cockpit & sprint planner):** dedicated `/estudio` route aggregating all 11 browser-local stores (readiness, streak, review queue, interview sprint planner with countdown, aggregated notes `.md`, JSON backup, two-step reset), plus zero-CLS `ResumeStudyBanner`, `IndustryProgressBadge`, and `HubExerciseStatus`.
- **Bundle & UX polish:** split `activity.ts`, `number-format.ts`, `done-store.ts`, `_lib/meta.ts`, `demo-feedback.ts`, `LazyFlashcardDrill`, `LazyExhibitDrill`, and `SimulatorMount`; fixed `.sqlPreview` keyboard scrollability, 44 px hub target, and `Segmented` wrapping at 375 px.

## Next task

1. Wait for CI (`check`, `supabase-rls`) on the PR for `feat/active-learning-studio-and-simulators` and squash-merge once green.
2. Optional cleanup: remove unused `src/components/guide/PagerCards.tsx` and `.pager*`/`.compactNavs` CSS; refresh visual baselines if desired.
3. Optional technical polish: review open Dependabot PRs (`#35` `thiserror`, `#40`, `#41`, `#42`); apply `20261226090000_sponsorships.sql` before enabling sponsorships.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
