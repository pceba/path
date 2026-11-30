# PROGRESS

Last updated: 2026-11-30 night (Claude Opus 5.5, orchestrator 3, handing over to orchestrator 4)

## Current step

**v8 + Phase 3 are live** (`main` = `bbc2aa6`, deployed on Vercel): light only, new header
buttons, "Inteligencia artificial", hero with letter cascade and index list, four-row logo wall,
six photo cards, compass rose logo, and every page on the wide layout with the restyled
primitives. All five new photos are credited (`docs/credits.md`); the IA photo was Unsplash+
(paid) and was swapped for a free one with Pablo's OK.

CI: `check`, `wasm`, `rust` green again (three config causes, `docs/notes/ci-red-2026-11.md`;
`npm run verify` now mirrors CI). `supabase-rls` still red in its signed-in axe step only (a spec
that never passed; diagnosis in `docs/design/nav-ux-plan.md` section 4).

## Next task

**Orchestrator 4: navigation, usability and UX.** Prompt: `docs/ORCHESTRATOR_PROMPT.md`. Brief:
`docs/design/nav-ux-plan.md` (inventory, problems, phases: audit → diagrams with Pablo →
implementation → ship). First batch: A1 inventory and flows, A2 heuristic and task audit, plus a
session to make `supabase-rls` green.

## Open threads

- Hero: the cascade word reserves two lines; option "IA" in the hero only (ask Pablo).
- Leftovers: `EmptyArt` still used by cv-review, library, match, practice; promote `tool-steps`;
  `Segmented` 1 px overflow at 343 px; `/cuenta/encaje` folder is dead (redirect);
  `docs/ownership.md` stale; LHCI perf `warn`; `big-law/proceso.mdx:5`; `/preparacion/cv-y-carta`.
- Branch protection on `main`: Pablo said not for now.

## Pablo's queue

Resend Verified → `ALERTS_LIVE=true` + R2 Part B; Supabase email templates; Vercel `www` → apex
308; firm logos, `/contribuir` inbox; Adzuna secrets for F8; define what "Empezar" does; delete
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
