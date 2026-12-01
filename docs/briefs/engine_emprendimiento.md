# Brief: Emprendimiento in the engine (Encaje, Diagnóstico, postings, alerts)

Emprendimiento is an industry since home visual pass 1 (hub, menus, compare), but the Rust/WASM
engine and everything keyed on it still know only six (`docs/handover/home1_v3.md`, "Engine-less
industry"). Pablo asked to bring it into Encaje (2026-12-01). Read `AGENTS.md`, `PROGRESS.md`,
`crates/README.md`, `docs/architecture.md`, `config/rules.yaml`, `config/skills.yaml`,
`config/lexicon.yaml` and `content/catalog.ts` (`RustIndustry`, `engineIndustry`) first.

## What to build

1. **Engine industry.** Add `entrepreneurship` (engine name; catalogue slug stays `emprendimiento`)
   to `cw-domain` `Industry` and wherever the crates enumerate industries; set `rust` on the
   catalogue entry and extend `RustIndustry`.
2. **Postings classifier** (`config/rules.yaml` `industries:`): conservative keywords for junior
   roles in startups and venture building (for example founder's associate, venture builder,
   startup in the company or title, aceleradora, incubadora). Respect the file's rules: specific
   phrases, order is priority, nothing that pulls in unrelated roles. Add classifier tests with
   real-looking titles that must and must not match.
3. **Encaje** (`cw-match`, `config/skills.yaml`, lexicon): expected skills for emprendimiento as
   `status: provisional`, each with a `why` and a `source`. There is no live guide, so use a
   research-notes source like PE/data/AI do (no invented facts, no pay, no dates). Links go to
   `prep:` guides or `resources:` only if resources exist.
4. **Diagnóstico** (`src/lib/quiz/`): give emprendimiento weights in the existing questions (and
   one new question only if needed to tell it apart), with unit tests that a founder-leaning set
   of answers ranks it first and that the other industries' rankings stay sane.
5. **Alerts, tracker and DB:** `lib/alerts/industries.ts`, tracker types, and a **new migration**
   that widens the industry check constraints in `alert_subscriptions` and `applications` to
   accept `entrepreneurship` (never edit old migrations; widening is non-destructive). RLS tests
   accordingly. CI `supabase-rls` is the only bench for SQL.
6. **Front end:** `/ofertas` filter, the hub «Ofertas» link (`components/industries/hub/tools.ts`)
   and any place that skipped emprendimiento because it had no engine mapping.
7. **WASM:** rebuild with `sh crates/cw-wasm/build.sh` (Windows Rust:
   `cargo +stable-x86_64-pc-windows-gnu`) so the stamp matches `config/{rules,lexicon,companies}.yaml`
   and the crates; commit the built files the repo already tracks.

## Rules

Own worktree from local `main`, `npm ci` first, commit after each step. Code, comments, commits
and docs in English; UI copy in Spanish. Every factual claim cites a source (AGENTS rule 8); no
scraping; never infer dates. Ask in the handover before adding a dependency. Server
`next start -p 5710` with `BASE_URL`, never 3000/3100/3250/3400. Before the last commit:
`cargo test` for the crates you touched, lint, typecheck, unit tests, `npx prettier --check .`,
and the Encaje, Diagnóstico, ofertas, candidaturas and alertas specs on desktop and mobile-375.
Handover `docs/handover/engine_emprendimiento.md` (20 lines max). Do not push or open a PR.

## Done when

Encaje ranks emprendimiento for a founder-like CV, Diagnóstico can put it first, postings with
the new keywords are classified as entrepreneurship, alerts and applications accept it, the WASM
stamp is current, and every check above passes.
