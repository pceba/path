# Handover nav0 A1: inventory and flows (2026-12-01, branch `claude/nav0-a1-inventory-ac5821`, not pushed)

**Produced** (read-only, no app code touched): `docs/ux/inventory.md` (every route: purpose, type, auth,
eyebrow/H1, primary action, reads/writes; naming census; local-vs-account data table with quotes),
`docs/ux/link-graph.md` (+ `.json`: surfaces, destination × surface matrix, entry/exit table, orphans,
dead ends, duplicates, dangling, phone vs desktop), `scripts/ux/` (crawl, analysis, rerunnable).

**Top findings (facts)**

1. All six `/preparacion/<guia>` pages are "En preparación" stubs, yet they are in the header "Recursos" menu, the home hero ("Procesos de selección"), the route stop, the palette, every guide's "Related" and the `/encaje` skill-gap buttons.
2. No guide chapter, hub or prep page links to any tool; most tools are dead ends before use (`/ofertas`, `/calendario`, `/candidaturas`, `/cv`, `/diagnostico`).
3. `/empezar`, `/contribuir` (footer only) and `/semana` (menus only) have no content inbound; `/cuenta/alertas` has none public. Header "Empezar" goes to `/encaje`; `/empezar` is not in the palette.
4. `/ofertas` "Añadir a candidaturas" always writes localStorage, even signed in; it surfaces later behind "Importarlas a mi cuenta". `saved_items` table is exported but nothing writes it. `/encaje` says "Crea una cuenta para guardarlo" but the profile is not synced.
5. `/dev/ui` and `/dev/art` return 200 in production; `NAV_LINKS` is unused; header never shows a signed-in state; eyebrows say "Herramientas" / "Herramienta" / "Ofertas"; several label variants per concept (naming census).

**Open questions for Pablo**: (a) hide or label the six prep stubs in primary nav? (b) what should header "Empezar" do (`/encaje` today, `/empezar` exists)? (c) is `/semana` meant to be public, given no page links to it? (d) guard `/dev/ui` and `/dev/art`?

**Checks run**: `npm ci`, `npm run build` (ok), `next start -p 5110`, Playwright crawl of 65 pages at 1280 and 375 px (no horizontal overflow, console errors only the 3 expected 404 probes), palette opened and probed, quiz and Encaje (fictional TXT CV) exercised, tracker form opened. **Not covered**: signed-in pages and postings (no Supabase locally; derived from code), the live site.
