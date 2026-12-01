# Briefs: three advances (Q question bank, G save postings, EV events)

Chosen by the orchestrator on Pablo's request (2026-12-02): three pieces that fill skeleton pages
with real function, use data the repo already has or official sources, and touch disjoint files.
Read `AGENTS.md`, `PROGRESS.md`, `docs/design/nav-ux-decisions.md`,
`docs/design/product-map-neon.md` (§2, §6, §7) and `src/components/ui/README.md` first. Next.js
16 differs from your training data: read `node_modules/next/dist/docs/` before touching Next APIs.

## Common rules

- Own worktree from local `main`; `npm ci` first; commit after each step. Code, comments,
  commits, docs in English; UI copy in Spanish (tú, direct, no hype), naming table names.
- Fixed rules: €0, no scraping (only official pages whose terms allow reading them, read by hand,
  one page per item), every factual claim cites a source, never infer dates, BYOK only, accounts
  16+, minimum personal data, no analytics. Industries are not a fixed count (`INDUSTRIES`).
- Identity v8 closed (palette C, Newsreader + Source Sans 3, no mono, light only, no em dashes or
  middle dots in UI text). Reuse `src/components/ui` primitives; do not edit them.
- Desktop first; keep 375 px without horizontal scroll, AA, keyboard, 44 px targets, reduced
  motion, axe clean, CLS about 0.
- Files you do not own: read only; requests go in the handover with the exact change. Ask (in
  the handover) before adding a dependency.
- Own server: Q `next start -p 5910`, G 5920, EV 5930 (add 1 if held), with `BASE_URL`; never
  3000/3100/3250/3400. Do not update visual baselines. Before the last commit: lint, typecheck,
  unit tests, `npx prettier --check .`, your specs on desktop and mobile-375.
- Handover `docs/handover/adv1_<q|g|ev>.md` (20 lines max). Do not push or open a PR.

## Q Question bank with a printable rubric (effort high)

Owned: `src/app/(public)/preparacion/preguntas/**`, new `src/components/question-bank/**` and
`src/lib/question-bank/**`, new `e2e/preguntas.spec.ts`. Read only: `src/lib/practice/**`
(modes, prompts, rubrics), `content/catalog.ts`.

Replace the outline page with a working bank built from the questions and rubrics the Práctica
con IA already uses (no new factual claims): filter by industry (`?industria=<slug>`, the hub links
already send it), by type (caso, técnica, comportamiento) and by text; each question shows what a
good answer covers (the rubric criteria); a **printable view** (print CSS: one question per block,
rubric as a checklist, no nav or footer) and «Practicar con IA» linking to
`/preparacion/practica-ia` with the question preselected if the practice page supports it (else
just the mode). Industries without questions show an honest empty state with links. Done when the
filters work as plain links, print preview is clean, and specs pass on 5910.

## G Save postings and see them in Mi cuenta (effort high)

Owned: `src/components/postings/**`, `src/app/(public)/ofertas/**`, new `src/lib/saved/**`,
`src/app/(account)/cuenta/**` (a «Guardados» section or `/cuenta/guardados`), `src/lib/supabase/**`
(only if needed), `supabase/tests/**` and a new migration only if `saved_items` needs a change,
`e2e/{ofertas,account}.spec.ts`, `e2e/a11y-signed-in.spec.ts`.

Today «Añadir a candidaturas» exists but `saved_items` is never written. Add «Guardar oferta» on
each posting: signed in, write `saved_items` (`kind='posting'`, `ref` = posting URL, plus the
title only); signed out, keep it in the browser with the same shape and offer to sync after
sign-in (import local saves once, deduped). A saved state on the button, «Guardadas» filter on
`/ofertas`, and a Guardados list in Mi cuenta with remove and «Añadir a candidaturas». Export and
delete-account flows must include saved items (check `/cuenta/exportar` and `delete_my_account`).
SQL runs only in CI `supabase-rls`: say what you could not run. Done when signed-out and signed-in
saving work, the account lists and removes saves, export includes them, specs pass on 5920.

## EV Events: listing, filters and calendar file (effort high)

Owned: `src/app/(public)/eventos/**`, new `content/eventos/**`, `src/lib/events/**`,
`src/components/events/**`, new `e2e/eventos.spec.ts`. Read only: `src/lib/calendar/**` (reuse its
`.ics` builder), `content/calendario/programas.yaml` (how sources and null dates are modelled).

Replace the outline page with a real listing of career events for students in Spain (ferias de
empleo, open days, hackathons, charlas de firmas) from a YAML file, modelled like the programmes
calendar: name, organiser, industry slugs, city or online, format, official URL, `source`, and
dates **only when the official page states them** (else null and the card says «Fechas en la web
oficial»). Seed 8 to 15 real entries, each read by hand from its organiser's official page (no
aggregators, no scraping, no personal data), across several industries and cities. Filters by
industry (`?industria=`), city and format as plain links; per-event «Añadir al calendario» (`.ics`,
only when dates exist) and «Guardar en candidaturas» is out of scope. A README in
`content/eventos/` explains how to add and review an entry (`reviewed_at`, `next_review`). Done when
the list renders from YAML with sources, filters work, no date is inferred, and specs pass on 5930.

## After merging (orchestrator)

Add any new routes to `sitemap.ts`, `a11y.spec.ts` and `live.spec.ts`; run `npm run verify`; push;
watch CI (`supabase-rls` if G adds a migration), Vercel and the live smoke.
