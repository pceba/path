# PROGRESS

Last updated: 2026-11-30 night (Claude Opus 5.5, orchestrator 3)

## Current step

**v8 + Phase 3 roll-out complete on local `main`; not pushed, not deployed.**

- v8 (`docs/design/v8-plan.md`, "Phase A choices"): light only, header Registrarse / Iniciar
  sesión / Empezar, "Inteligencia artificial", hero with letter-cascade word and index list,
  four-row logo wall, six equal photo cards, background route lines, compass rose logo.
- Phase 3 (`docs/briefs/p3_rollout.md`, handovers `docs/handover/p3_*.md`): every page on the wide
  layout with the restyled primitives (P1: footer with "Quién hay detrás", header current-section
  stop, PageHeader aside, `RouteDivider`; P2 industries hub and guides with photo hero and route
  reading bar; P3 Encaje, CV, Práctica, Diagnóstico; P4 Candidaturas, Ofertas, Semana, Calendario,
  Alertas with `data-views/RouteArt`; P5 Preparación, Recursos, Empezar, Contribuir, Legal, Cuenta).
- `npm run verify` green apart from one integration spec fixed after (680 Playwright, 389 unit),
  baselines regenerated (`a02608b`).
- **CI was red since 2026-11-29** (three config causes, `docs/notes/ci-red-2026-11.md`). Fixed on
  `main` and in PR pceba/path#1 (`ci/fix-red-jobs`, from `origin/main`) to validate without
  deploying v8; a fourth cause surfaced there (bulk insert keys in `a11y-signed-in`), fixed too.

## Next task

1. Check PR #1 CI; when green, merge it (or close it once `main` is pushed with the same commits).
2. Deploy (push `main`) only after Pablo gives the five photo source links (fill `PENDING` rows in
   `docs/credits.md`); then `gh run list` until CI is green, live smoke 35/35, screenshots in
   `docs/screenshots/v8-home/` (delete `v7-home/`).
3. Then the navigation, sections and connections pass Pablo announced (no brief yet).

Open question for Pablo: the cascade word reserves two lines, so short words leave air above the
lead (notably at 375 px). Option: "IA" instead of "inteligencia artificial" in the hero only.
Branch protection on `main`: Pablo said not for now.

## Open threads

- Leftovers: `components/art/EmptyArt` still used by cv-review, library, match, practice (swap
  to `RouteArt`); cover art kept for OG and `IndustryCard` fallback; promote `tool-steps` to a ui
  primitive; `Segmented` 1 px overflow at 343 px with three options; `Breadcrumbs` above
  PageHeader; `docs/ownership.md` stale; `week` icon; `cw-match` reasons; `/preparacion/cv-y-carta`
  empty; LHCI perf `warn`; `big-law/proceso.mdx:5`.

## Pablo's queue

Photo links (above); Resend Verified → `ALERTS_LIVE=true` + R2 Part B; Supabase email templates;
Vercel `www` → apex 308; firm logos, `/contribuir` inbox; Adzuna secrets for F8; delete
`.claude/worktrees/` folders.

## Gotchas

- Before pushing: `npm run verify`; after pushing: `gh run list --limit 3` until green (Vercel
  deploys even when CI is red). `supabase-rls` only runs in CI (no Docker here).
- Parallel sessions running Playwright hold 3000/3100/3250: never run the suite while they do
  (it would reuse their server and test their code).
- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu` with WinLibs `mingw64/bin` on PATH.
- WASM stamp covers only `config/{rules,lexicon,companies}.yaml` + crates; rebuild with
  `sh crates/cw-wasm/build.sh`.
- Full-suite flakes under load: `preparacion-library` search, `home-tour`, hero rotation, mobile
  Buscar, `shell` phone palette, `punctuation.test.ts` (60 s timeout now).
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
