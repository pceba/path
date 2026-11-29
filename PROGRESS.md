# PROGRESS

Last updated: 2026-11-29 evening (Claude Opus 5.5, orchestrator)

## Current step

Waves 4 and 5 are merged on main and deployed to **https://pathcareers.app** (noindex). Next:
**wave 5b (I1-I7: integration, fixes, quality bar)** in `docs/plan-next.md`; new orchestrator
prompt in `docs/ORCHESTRATOR_PROMPT.md`.

- Wave 4 (reports in `docs/audit/`): R1 UI audit + `docs/screenshots/v5/`, R2 live check
  (`e2e/live.spec.ts`, `LIVE_URL`), R3 code health, R4 facts, R5 axe, R6 CSP/headers + pgTAP RLS
  in CI (`supabase-rls` green) + postings revoke migration applied.
- Wave 5: U1 primitives (`/dev/ui`), U2 tokens 2.0 (`docs/design/tokens.md`, contrast proofs),
  U4 covers/icons/empty art (`/dev/art`), U3 motion (`motion.css`, view transitions, count-ups),
  U5 home (live demos with fictional data, "Prueba Encaje aquí" with WASM on click, tour),
  U6 mobile (bottom bar, Dialog as sheet < 600 px, filter sheet, 44 px targets, manifest),
  U7 polish (sources drawer, `/ofertas` density, kanban cards, `/calendario` one notice,
  onboarding ring), U8 perf (bundle budget in CI, Lighthouse CI with perf as `warn`,
  `docs/audit/perf.md`: mobile perf 71-90, `/candidaturas` CLS 0.28).
- Domain switch: `SITE.url` (`src/lib/site.ts`), magic-link callback on the canonical origin
  (`authOrigin`), Spanish auth templates `docs/supabase-email-templates.md`.
- `/ofertas` was empty in prod (fetch errors swallowed): URL normalised, publishable keys not
  sent as Bearer, failures logged; prod now shows the 27 postings.
- Integration fix after merge: 44 px targets for the home tour picker and section links.
- Live smoke (`e2e/live.spec.ts`) after deploy: 33/35. Fixed `/ofertas` React #418 (dates now
  formatted in Europe/Madrid, which also fixed the search). Still failing: `/encaje` shows no
  "Por qué aparece aquí" list with real postings → wave 5b **I0**.
- Gemini deep research prompts per industry: `docs/research/gemini-prompts.md`.

## Next task

Wave 5b: write `docs/briefs/w5b_integration.md` (I0 first, then I1-I6 in parallel); I7 after
Pablo OKs the deletions. Then wave 6 first half (F1-F4). When Gemini reports arrive
(`docs/research/sources/gemini-<industry>-*.pdf`), one session per report writes a verified digest.

## Pablo's queue

Resend Verified → R2 Part B (`docs/audit/live.md`); paste Spanish templates in Supabase; Vercel
`www` → apex 308; decisions: firm logos, `/contribuir` inbox, I7 deletions. Alerts go live on the
06:17 UTC run (all secrets set; no subscribers yet).

## Gotchas

- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu` with WinLibs `mingw64/bin` on PATH.
- `cargo test` regenerates `src/lib/generated/`; commit it. Rebuild WASM: `sh crates/cw-wasm/build.sh`.
- Parallel sessions: each runs its own `next start -p 41x0` + `BASE_URL`; killing processes from
  the orchestrator is blocked. Fresh worktrees need `npm ci`. `rm -rf .next` after route moves.
- Background suites: use a new log file per run (a wait loop can match an old `EXIT`).
- `format:check` covers `docs/` including JSON: prettier new files.
- Supabase: `npx supabase db query --remote --read-only`; migrations `db push --remote --yes`.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
- ~21 worktrees in `.claude/worktrees/` + merged `claude/*` branches: ask before removing.
