# Briefs R1-R6 (wave 4: audit, verify, consolidate)

Master plan: `docs/plan-next.md` (wave 4). Common rules: read `AGENTS.md`, `PROGRESS.md`
(gotchas) and only the files your item names. Branch from the local `main` (`ws4/<id>-<slug>`),
no push. Touch **only** your owned files; anything else goes as a request in your handover.
No new dependencies (R5 has one exception, see below). UI copy in Spanish (tú); code, comments
and docs in English. Commit after each step. Before your final commit, all checks green:
`npm run typecheck && npm run lint && npm run format:check && npm test && npm run build && npx playwright test`
(kill orphan `next start` / `next dev` on :3000/:3100 first, or you test another worktree's build;
`consulting.spec.ts` "proceso lists" is known-flaky, rerun it alone). Run `npx prettier --write`
on every Markdown file you add. Reports go in `docs/audit/<file>.md`: severity-ranked
(**P0** broken/unsafe, **P1** wrong/confusing, **P2** polish), each finding with route or
`file:line`, what is wrong, the fix, and whether you fixed it. Handover `docs/handover/<id>.md`
≤20 lines. Final message: branch, commits, files touched outside owned, what is undone.
Aim for ~40 minutes. Fix only what your item allows; report the rest.

Routes to cover (all audits): `/`, `/industrias`, `/industrias/{banca-de-inversion,consultoria,big-law}`
(hub + every subpage), `/preparacion` (+ one `[guia]`), `/recursos`, `/empezar`, `/diagnostico`,
`/encaje`, `/candidaturas`, `/calendario`, `/practica`, `/ofertas`, `/contribuir`, `/legal/*`,
`/entrar`, `/cuenta` (signed-out redirect), `/alertas/baja`, the 404 page. Shared chrome: header
dropdowns, mobile menu, Ctrl/⌘K palette, dialogs, toasts, footer. Theme: `data-theme` on
`<html>` (see `src/app/layout.tsx`, `src/styles/tokens.css` uses `light-dark()`).

## R1 Visual audit (read-only)

Owned: `docs/audit/ui.md`, `docs/screenshots/v5/`, `e2e/capture-v5.mjs` (new script, may copy
`e2e/capture-screenshots.mjs`). Build and `next start`, then capture every route above at 1280 and
375 px, light and dark (force `data-theme`), plus open states: header dropdown, mobile menu,
palette, one dialog (posting detail on `/ofertas`), one toast. PNG names
`<route-slug>_<width>_<theme>.png`; keep the folder under ~25 MB (JPEG quality 80 or
`fullPage` only where it matters). Then review them as a designer: inconsistent spacing, type
sizes and radii between pages, primitives restyled locally, overflow or horizontal scroll at
375 px, dark-mode contrast or missing tokens, cramped or empty sections, misaligned grids,
inconsistent page headers, empty states, chip styles. Group findings by route plus a
"cross-cutting" section that feeds U1 (primitives) and U2 (tokens): list every local
re-implementation of a chip, card, page header, empty state or filter bar with `file:line`.
**No code fixes.**

## R3 Code health

Owned: dead files you delete (only if nothing imports them; `git grep` proves it),
`playwright.config.ts`, `e2e/consulting.spec.ts`, `docs/audit/code.md`. Find: unused components
(`src/components/nav/PrevNext.tsx`, `src/components/nav/ResourceList.tsx` and any other file no
route imports), unused exports, unused CSS module classes, duplicated helpers across
`src/lib/*` and `src/components/*` (slug maps, date formatting, localStorage try/catch wrappers,
industry labels). Fix the flaky `consulting.spec.ts` "proceso lists" (find the root cause: a
wait on hydration, an animation, a race; no blind retries or timeouts). Record per-route First
Load JS from `npm run build` output and flag routes over 200 kB and any route that pulls the WASM
bundle other than `/encaje`. **Delete** dead files and dead CSS classes; for duplicated helpers
only **report** with a proposed home (U1/U2 will consolidate), unless the duplicate lives in two
files nobody else in this wave edits. Ask in your final message before deleting anything you are
not sure is dead.

## R4 Facts and rules pass

Owned: `docs/audit/facts.md`; fixes in UI data/copy files only: `src/lib/compare/`,
`src/lib/quiz/`, `src/lib/practice/` (prompts), `src/components/marketing/` (home stats and
mockups), `src/components/compare/`, `src/app/(public)/page.tsx`. Never edit `content/` (report
instead). Trace every number and factual claim shown in UI code (not MDX) to a source in
`content/` front matter or to an official page already cited there: comparison table on
`/industrias`, quiz weights and result copy, home stats and product mockups, practice prompts and
rubrics, `/calendario` programme list, `/ofertas` copy. Rules to enforce (`docs/plan-next.md`,
`docs/decisions.md`): six industries only; never segment by year of degree; never name "target"
universities or rank universities; pay only from named studies, by level, never per firm; no
invented dates; mockups use clearly fictional data. For each claim: traced (source),
fixed (now traced or softened to what the source says), or removed. If a claim cannot be traced,
soften or remove it; never invent a source.

## R5 Accessibility

Owned: `e2e/a11y.spec.ts` (new), `docs/audit/a11y.md`; fixes limited to accessibility
attributes and focus handling (`aria-*`, labels, roles, `alt`, heading levels, focus traps,
skip link, `:focus-visible` styles) in any `src/components/**` or `src/app/**` file. Do not
change layout, copy meaning or visuals beyond focus rings. **Dependency**: `@axe-core/playwright`
as a devDependency is allowed only if the orchestrator's message says Pablo approved it; then
`npm i -D @axe-core/playwright` and run axe (WCAG 2.2 AA tags) on every route above at both
Playwright projects, light and dark. If not approved, write `e2e/a11y.spec.ts` with Playwright's
built-in `toMatchAriaSnapshot`/role queries and manual checks. Also: keyboard walk of the header,
mobile menu, palette (open, navigate, Escape returns focus), every Dialog (focus trap, initial
focus, return focus), tracker drag "Mover a…" menu, quiz, practice form; every form control has a
label; live regions announce toasts and tracker moves; visible focus everywhere; no positive
`tabindex`. The spec must pass and stay in the suite.

## R6 Security and privacy

Owned: `next.config.mjs` (headers only; keep `redirects` and MDX as they are),
`src/proxy.ts` or `src/middleware.ts` only if a nonce-based CSP needs it (read
`node_modules/next/dist/docs/` on CSP first: Next 16 renamed things), `supabase/tests/` (new),
`.github/workflows/ci.yml` (one new job), `e2e/security.spec.ts` (new), `docs/audit/security.md`,
fixes in `src/lib/byok/`, `src/app/api/**`, `src/lib/supabase/`. Tasks:

1. **Headers**: CSP (script-src with nonce or hashes as the Next 16 docs recommend;
   `'wasm-unsafe-eval'` for `/encaje`; `connect-src` self, the Supabase project URL from
   `NEXT_PUBLIC_SUPABASE_URL`, and the three BYOK provider endpoints used in `src/lib/byok/`;
   `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`),
   `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy:
strict-origin-when-cross-origin`, `Permissions-Policy` (camera, mic, geolocation off; mic
   stays off until F4 voice mode), `Cross-Origin-Opener-Policy`. Every e2e spec must still pass
   with the CSP on (no console CSP violations on any route; assert it in `security.spec.ts`).
2. **RLS in CI**: SQL tests in `supabase/tests/` (pgTAP via `supabase test db`, or plain SQL run
   with `psql`) proving each table in the 4 migrations: anon cannot read/write user rows; user A
   cannot read/update/delete user B's rows; postings are read-only for anon. CI job: `supabase
start` (the `supabase` devDependency already exists) + `supabase db reset` + tests. No real
   project secrets in CI for this job.
3. **BYOK**: Playwright test on `/practica` with route interception proving the key is sent only
   to the chosen provider host, never to our origin, and never written to anything but the
   browser store the code documents; no key in URLs or logs.
4. **Export/delete**: check `/cuenta/exportar` covers every user table (accounts, alerts,
   applications) and account deletion cascades or deletes all of them; fix gaps in owned files,
   otherwise report.
5. **Logs**: grep server code for logging of emails, tokens or request bodies; remove PII.

Migrations: if a fix needs one, write it additive only and **do not apply it**; say so in the
final message (the orchestrator applies it).
