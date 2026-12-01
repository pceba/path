# PROGRESS

Last updated: 2026-12-01 (Claude Opus 5.5, orchestrator 4, Phase 1 mid-merge)

## Current step

**Nav Phase 1 (full product skeleton) in progress.** Briefs `docs/briefs/nav_phase1.md`, decisions
`docs/design/nav-ux-decisions.md`. Merged into local `main` (not pushed): R routes (moves with
308, `/semana` gone, outline pages for Preparación, Eventos, Comunidad), H hubs (six industries,
ten chapters, legacy slugs 308), E (`/empezar` triage, "Siguiente paso" band), A (`study_year`
dropped in a new migration, signed-in postings to `applications`, `/alertas`, `/cuenta/practica`,
weekly alerts on Mondays), plus fixes `9d09de6`. Handovers `docs/handover/nav1_{r,h,e,a}.md`.
Typecheck green; vitest: only `nav/catalog.test.ts` (4) and `ui/mobile.test.tsx` (1) fail, both
N's files, requests sent to N.

## Next task

1. Wait for session **N** (nav shell, branch `claude/nav1-n-shell-*`, worktree); it was told to
   merge `main` and fix the tests above. Merge it, then delete `ROUTES.week` and
   `src/lib/onboarding/` if unused (`components/account/OnboardingCard.tsx` imports it).
2. Leftover requests: add `/alertas` to `sitemap.ts` and `a11y.spec.ts`; drop the
   `status === "live"` filter in `sitemap.ts:30` (all 60 chapters exist); new chapters into the
   a11y list; `crates/cw-alerts/src/render.rs` «resumen diario» → «semanal» (+ ADR-005);
   `src/app/dev/{encaje,home-v7}` still served in production; `/dev/*` specs need `next dev`;
   `lib/compare` and `Quiz.tsx` «Guía en preparación» → «Sin datos citados»; delete unused
   `marketing/IndustryFilter.tsx`; `skills-data.ts` still links `caso-practico` (generated).
3. Then `npm run verify`, regenerate visual baselines, check pages at 1280, push, watch CI
   (`supabase-rls` is the first run of A's migration), Vercel, live smoke.
4. Questions for Pablo from handovers: outline heading «Qué cubre esta página»; chapter 5 name
   «Empresas en España» vs «Tipos de empresas»; alerts on Monday; keep «Los envíos aún están en
   pruebas» on `/alertas`; `/diagnostico` band generic (quiz stores nothing).

## Open threads

- Hero: the cascade word reserves two lines; option "IA" in the hero only (ask Pablo).
- Leftovers: `EmptyArt` still used by cv-review, library, match, practice; promote `tool-steps`;
  `Segmented` 1 px overflow at 343 px; `/cuenta/encaje` folder is dead (redirect);
  `docs/ownership.md` stale; LHCI perf `warn`; `big-law/proceso.mdx:5`; `/preparacion/cv-y-carta`.
- Branch protection on `main`: Pablo said not for now.

## Pablo's queue

Resend Verified → `ALERTS_LIVE=true` + R2 Part B; Supabase email templates; Vercel `www` → apex
308; firm logos, `/contribuir` inbox; Adzuna secrets for F8; delete
`.claude/worktrees/` folders.

## Gotchas

- Before pushing: `npm run verify`; after pushing: watch CI and Vercel, then live smoke. Vercel
  deploys even when CI is red. `supabase-rls` only runs in CI (no Docker here).
- Parallel sessions running Playwright hold 3000/3100/3250: never run the suite while they do.
- `typecheck` runs `next typegen` first (image types on a clean checkout).
- WASM stamp covers only `config/{rules,lexicon,companies}.yaml` + crates; rebuild with
  `sh crates/cw-wasm/build.sh`. Windows Rust: `cargo +stable-x86_64-pc-windows-gnu`.
- Live smoke catches what local suites miss (console errors from SVGs on production data).
- Flakes under load: `preparacion-library` search, `home-tour`, hero rotation, mobile Buscar,
  `shell` phone palette.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
