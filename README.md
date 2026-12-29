# Path

Free guide in Spanish for university students in Spain who want to get into demanding
industries: consulting, investment banking, Big Law, private equity, data science, AI and
entrepreneurship. Every factual claim cites a source and a review date; preparation tools,
official postings, a calendar, alerts and an application tracker live in the same place.

- Production: <https://pathcareers.app> (pre-launch, `noindex` until the public launch)
- Status, next task: [`PROGRESS.md`](PROGRESS.md)
- Strategy, roadmap and open decisions: [`docs/strategy/`](docs/strategy/00-executive-summary.md)
- Rules for contributors and AI agents: [`AGENTS.md`](AGENTS.md)

## Product

| Pillar        | What it offers                                                                                                                                              |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Industrias    | One hub per industry with ten chapters (how it works, roles, firms, pay from cited studies, process…) and an exercise; Diagnóstico quiz                     |
| Preparación   | CV guide and AI CV review, AI interview practice (the user's own API key), question bank with rubrics, resources                                            |
| Oportunidades | Encaje (CV vs industries and postings, computed in the browser), postings from official APIs, events, programme calendar, application tracker, email alerts |
| Comunidad     | Structure only for now (clubs, Q&A and peer practice are planned)                                                                                           |
| Cuenta        | Magic-link accounts (16+), synced saved items and applications, export and deletion of all data                                                             |

## Architecture

```
GitHub Actions (cron)                      Browser
  cw-pipeline: collect → classify → upsert   Next.js pages (static + server)
  cw-alerts:   weekly digest → Resend        cw-wasm: CV parsing and matching, on device
            │ service role                   BYOK: AI calls go straight to the provider
            ▼                                          │ anon key + RLS
        Supabase (EU): Postgres + Auth + RLS  ◄────────┘
```

- **Web**: Next.js 16 (App Router) + TypeScript (strict) + MDX, plain CSS with design tokens
  (`src/styles/tokens.css`), hosted on Vercel. This Next.js version differs from older ones:
  read `node_modules/next/dist/docs/` before changing framework code.
- **Data**: Supabase Postgres in the EU, magic-link auth, row-level security on every table,
  pgTAP tests. Migrations in `supabase/migrations/`.
- **Engine**: a Rust workspace in `crates/` (sources, classification, matching, alerts). The
  matching and CV parsing are compiled to WebAssembly (`src/lib/wasm/`), so the CV never leaves
  the device. Background: [`docs/architecture.md`](docs/architecture.md).
- **AI**: bring-your-own-key only; the key stays in the browser's `sessionStorage`.

## Repository map

| Path                 | Contents                                                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`           | Routes: `(public)`, `(account)`, `api`; `/dev/*` pages exist only outside production                                                |
| `src/components/`    | UI, grouped by feature (`ui/` holds the shared primitives)                                                                          |
| `src/lib/`           | Domain logic, Supabase clients, generated types (`generated/`), WASM bundle (`wasm/`)                                               |
| `content/`           | MDX guides per industry with `meta.ts` sources, catalogue, events, calendar, legal texts                                            |
| `config/`            | YAML rules, lexicon, companies, logos, skills (embedded in the Rust engine)                                                         |
| `crates/`            | Rust workspace (`cw-domain`, `cw-sources`, `cw-classify`, `cw-pipeline`, `cw-match`, `cw-cv`, `cw-lexicon`, `cw-wasm`, `cw-alerts`) |
| `supabase/`          | Migrations, seed, pgTAP tests, local config                                                                                         |
| `e2e/`               | Playwright specs (desktop and 375 px), axe checks, a mock PostgREST server, fixtures                                                |
| `scripts/`           | Bundle budget, WASM stamp check, launch and ops checks                                                                              |
| `docs/`              | Strategy, decisions, architecture, design, UX and security audits, research                                                         |
| `.github/workflows/` | CI, Lighthouse, daily postings, weekly alerts, Supabase keep-alive                                                                  |

## Getting started

Requirements: Node 24 and npm. Optional: Rust stable (with a C toolchain on Windows, see
`docs/decisions.md` ADR-003) to work on `crates/`; Docker to run the database tests locally.

```powershell
npm ci
Copy-Item .env.example .env.local   # then fill the Supabase URL and anon key (staging)
npm run dev                         # http://localhost:3000
```

Without Supabase variables the public pages work and account features are disabled.

| Command                      | What it does                                                                |
| ---------------------------- | --------------------------------------------------------------------------- |
| `npm run dev`                | Development server                                                          |
| `npm run build` / `start`    | Production build and server                                                 |
| `npm run typecheck`          | `next typegen` + `tsc --noEmit`                                             |
| `npm run lint`               | ESLint (flat config)                                                        |
| `npm run format`             | Prettier write (`format:check` to verify)                                   |
| `npm test`                   | Vitest unit tests                                                           |
| `npm run e2e`                | Playwright (`npx playwright install chromium` once)                         |
| `npm run verify`             | Everything CI's `check` job runs, plus the bundle budget and the WASM stamp |
| `cargo test --workspace`     | Rust tests; also regenerates `src/lib/generated/` TypeScript types          |
| `sh crates/cw-wasm/build.sh` | Rebuild the WebAssembly bundle after changing the engine or `config/`       |

## Quality gates

Run `npm run verify` before every push. CI (`.github/workflows/ci.yml`) runs four jobs:
`check` (types, lint, format, unit tests, build, Playwright with axe), `wasm` (committed bundle
matches the source), `rust` (fmt, clippy with warnings as errors, tests) and `supabase-rls`
(local Supabase, migrations, pgTAP and integration tests). Lighthouse CI runs separately.
Vercel deploys `main` even if CI fails, so check CI and the live smoke test
(`LIVE_URL=https://pathcareers.app npx playwright test e2e/live.spec.ts`) after each push.

## Rules that shape the code

UI copy in Spanish; code, comments, commits and docs in English. Every factual claim in
`content/` cites a source. No scraping (official APIs and feeds only), no tracking without
consent, accounts 16+, minimum personal data in the EU, AI only with the user's own key, and
pages that work at 375 px with keyboard access and AA contrast. The full list is in
[`AGENTS.md`](AGENTS.md); accepted decisions are in [`docs/decisions.md`](docs/decisions.md).

## Licence

Code: proprietary, all rights reserved ([`LICENSE`](LICENSE); versions published publicly before
the private-repository switch retain their original MIT grant). Guide content in `content/`:
CC BY-NC-SA 4.0 for new content, with previously published versions retaining CC BY-SA 4.0
([`content/LICENSE`](content/LICENSE); decisions D2 and D3 in
[`docs/strategy/16-open-decisions.md`](docs/strategy/16-open-decisions.md)).
