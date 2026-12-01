# Briefs Phase 0: navigation and UX audit (A1, A2) plus CI `supabase-rls` (C1)

Plan: `docs/design/nav-ux-plan.md` (inventory, problems, phases). This batch is **Phase 0**: two
read-only audit sessions that produce the evidence for Phase 1 (diagrams and decisions with
Pablo), plus one session that turns the last red CI job green. Read `AGENTS.md`, `PROGRESS.md`,
`docs/design/nav-ux-plan.md`, `src/components/ui/README.md` and `src/components/ui/site-data.ts`
first. Next.js 16 differs from your training data: read `node_modules/next/dist/docs/` before
touching Next APIs.

Common rules:

- Own worktree from local `main`; `npm ci` first. Commit after each step. Code, comments,
  commits, docs in English; quote UI copy in Spanish exactly as it appears.
- **A1 and A2 change no app code**: they only write their own docs and screenshots. Opinions go
  in a clearly marked "Recommendations" section, separate from the facts.
- Do not reopen visual decisions (`docs/design/v8-plan.md`: palette C, fonts, logo, photos).
  This round is about structure, naming, wayfinding and next steps.
- Never put personal data in a request to an outside service; do not sign in anywhere except the
  local stack. Never infer dates; postings have titles only.
- Own server, built from your worktree: A1 `next start -p 5110`, A2 5120, C1 5130 (add 1 if
  held), with `BASE_URL`. Never kill other servers; never run the full Playwright suite on the
  shared 3000/3100/3250 ports.
- Handover `docs/handover/nav0_<a1|a2|c1>.md` (20 lines max): what you produced, top findings,
  open questions for Pablo, checks run.

## A1 Inventory and flows (effort high, read-only)

Owned: `docs/ux/inventory.md`, `docs/ux/link-graph.md` (and an optional generated
`docs/ux/link-graph.json`), `scripts/ux/` (throwaway analysis scripts, may be deleted at the end).

1. **Route inventory**: every route under `src/app/` (pages, redirects in `next.config.mjs`, route
   handlers that return pages or downloads). For each: purpose in one line, page type (landing,
   reading, tool, listing, form, account), auth state (public, signed-in only, either), H1 and
   eyebrow as rendered, the primary action above the fold, and the data it reads or writes
   (localStorage keys, Supabase tables, BYOK key, WASM).
2. **Link graph**: entry points (header menus, phone menu, bottom bar, footer, palette, home
   sections, in-page links, MDX content, emails in `emails/`) and exits for every route. Derive it
   from code (`site-data.ts`, `content/catalog.ts`, `href=` and `ROUTES.` usages, MDX links) and
   check it against the running build (crawl `BASE_URL` at 1280 and 375 px; the header and phone
   menus differ). Output a table plus a list of **orphans** (no entry point), **dead ends** (no
   exit except the shell), **duplicates** (same destination, different labels) and **dangling**
   targets (redirects, empty pages such as `/preparacion/cv-y-carta`, `/cuenta/encaje`).
3. **Naming census**: every label used for each concept (menu, button, heading, breadcrumb,
   palette, footer, metadata title, URL). One row per concept, every variant with where it
   appears. This is the input to the Phase 1 naming table.
4. **Local vs account data**: what each tool stores in the browser, what syncs to the account,
   and what the UI tells the user about it (quote it).

Done when `docs/ux/inventory.md` and `docs/ux/link-graph.md` answer, for any route: how do I get
here, where can I go next, what is it called, and what does it save.

## A2 Heuristic and task audit (effort high, read-only)

Owned: `docs/ux/audit.md`, `docs/screenshots/ux-audit/` (light, PNG, named
`<task>-<step>-<1280|375>.png`). Use the `design-critique` and `accessibility-review` skills.

1. Run five tasks as a first-time student who has never heard of Path, at 1280 and at 375 px,
   starting from `/` each time:
   - T1 pick an industry and read its guide;
   - T2 check my CV against the offers;
   - T3 prepare a case interview for next week;
   - T4 track an application I just sent;
   - T5 set an alert for new postings (stop at the sign-in step; do not create accounts).
     For each step: screenshot, URL, what you clicked and why, clicks and scroll screens so far,
     friction (what was unclear, missing or repeated). A task fails if a reasonable student would
     give up or land somewhere wrong.
2. **Heuristic pass** (Nielsen's ten plus "what do I do next?") over the shell and every page
   type: header, phone menu, bottom bar, palette, breadcrumbs, footer, one landing, one guide,
   each tool, one listing, account pages as seen signed out. Rate each finding by severity
   (0 to 4) with evidence (screenshot or quote).
3. **Mobile navigation**: the three systems on a phone (bottom bar, header menu, palette). Which
   one a first-time user reaches for, overlaps, and what each misses.
4. Check the starting hypotheses in section 2 of the plan: confirm, refute or refine each one
   with evidence. Add what the plan missed.

Done when `docs/ux/audit.md` has a task table (task, steps,
clicks, success, top friction), a severity-ranked findings list, and the hypotheses verdicts.

## C1 CI `supabase-rls` green (effort high)

Owned: `e2e/a11y-signed-in.spec.ts`, the `supabase-rls` job in `.github/workflows/ci.yml` (only
that job), `docs/notes/ci-red-2026-11.md` (append a section). Read-only: `supabase/`, the
account pages and `src/lib/supabase/`; if a real product bug shows up there, describe it in the
handover as a request, do not fix it here.

Diagnosis so far (plan section 4 and the CI log of run 46452977799): the spec never passed.

1. `/cuenta/encaje` is now a redirect to `/encaje` (`next.config.mjs`): drop that check or assert
   the redirect, do not resurrect the page.
2. The desktop and phone projects sign the same seeded users in parallel; resetting the password
   in one worker invalidates the other (`invalid_credentials`). Make sign-in happen once per run
   (for example a single project for this spec, `test.describe.configure({ mode: "serial" })`,
   or a setup step that writes `storageState`), whichever is simplest and keeps both viewports
   covered if possible.
3. `/cuenta/exportar` returned no `attachment`, and `/cuenta` and `/cuenta/alertas` did not render
   for the seeded user: find out why (cookie format, server env at build time, seed data) and fix
   the test setup. Never weaken an axe assertion to get green; a real a11y violation is a finding
   to fix in the owning page only if it is a one-line change, otherwise report it.

There is no Docker locally, so CI is the test bench: **push your branch `nav0-c1-rls` and open a
draft PR** to `main` so the `pull_request` trigger runs CI; iterate until every job is green
(`gh run watch` in the background). This session may push only that branch. Done when the PR's
CI is fully green, with the run id in the handover. Do not merge; the orchestrator does.
