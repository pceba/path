# Handover nav1 N: navigation shell and search

Branch `claude/nav1-n-shell-26234d`. Nothing pushed. No routes added, moved or deleted.

**Changed**

- `site-data.ts` (outside `ROUTES`): `NAV_PILLARS` + `pillarItems` + `FOOTER_GROUPS`, copy from Neon §4 (no middle dots). `TOOLS` and `NAV_LINKS` are gone. `nav/nav-menus.ts` adds the six industries from the catalog; header, bottom bar and palette all read it.
- Header: four pillar menus, Buscar, Empezar (now `/empezar`, was `/encaje`), Entrar or Mi cuenta. Menus open on click or Enter/Space/ArrowDown only, close on Escape, outside click or focus leaving. Hover does nothing (F9).
- Session: the shell stays static (reading cookies in a layout would make every page dynamic). An inline script sets `html[data-session]` from the Supabase `sb-*-auth-token` cookie before paint, as the announcement does; the PKCE `-code-verifier` cookie is ignored; the header re-checks after each navigation. It is a hint; `/cuenta` still validates on the server.
- Footer: four columns. Palette: pillars, industries and chapters, guides, account, legal; no badges. Bottom bar: four pillars (each opens a sheet) plus Buscar. Home links point to `cvReview` and `practiceAi`.

**Requests for files I do not own**

- `ROUTES`: drop `week`, and `cv`/`practice` once nothing uses them (my code does not).
- I touched two files outside my list, so expect a trivial merge: `src/components/ui/index.ts` (exports) and `src/components/art/art.test.tsx` (it imported `TOOLS`).
- `IndustryCard` (H) still prints «En preparación» on the home cards. I removed my specs' assertions on it; after H merges, add the absence check in `home-v7-sections.spec.ts`.
- R specs, new names: `a11y-reduced-motion.spec.ts:168-171` button and dialog «Herramientas» → «Oportunidades»; `practica.spec.ts:249-253` open «Preparación» and expect href `/preparacion/practica-ia`; `semana.spec.ts` goes with `/semana`.
- `home.spec.ts` "every industry has a hub" only checks the H1; hub chapters belong to H's specs.

**Checks (port 5220, desktop and mobile-375)**: lint, typecheck, `npm test` (404 pass), build; Playwright `header`, `shell`, `home`, `home-product`, `home-v7-hero`, `home-v7-sections`, `mobile`, `a11y-open-states` (axe on all four menus), `ui-primitives`: all pass. `header.spec` proves hover then click leaves the menu open and runs every pillar link in two clicks (targets other sessions build may 404 here).

**After merging main (R, H, E, A)**: `catalog.test.ts` updated (ten chapters, legacy slugs, `prepHref`). Specs on `/dev/*` (`ui-primitives`, `mobile` dialog/sheet, `home` tabs) now use `DEV_URL` (default 3100) and skip when `BASE_URL` is set without it. Removed the `/industrias` «Próximamente» chip test (H dropped the filter). `ui-primitives` h1-offset test also exempts `/practica` and `/contribuir` (breadcrumbs). Nothing left to do on my side.

**Open for Pablo**: hero rows «Mi encaje» and «Eventos cerca de mí» (links to Calendario) keep their v8 names; `security.spec` matches «Mi encaje». Rename together if wanted.
