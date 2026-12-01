# UX link graph: entry points, exits, orphans (A1, nav/UX Phase 0)

Facts only; opinions are in "Recommendations" at the end. Route facts (purpose, page type, names,
data) are in `docs/ux/inventory.md`. The raw graph is `docs/ux/link-graph.json`.

**Method.** Code-derived first (`site-data.ts`, `Header.tsx`, `BottomBar.tsx`, `Footer.tsx`,
`palette-data.ts`, `content/catalog.ts`, every `href=`/`ROUTES.` use and every MDX link:
`scripts/ux/extract-links.mjs`), then checked against a production build crawled with Playwright at
**1280 and 375 px** (`scripts/ux/crawl.mjs`, 65 pages per width, same results except where noted).
The crawl opens each header menu (hover), the phone menu, the bottom-bar sheet and the palette, and
records every `<a href>` by region. Signed-out only: the local server has no Supabase, so account
and signed-in edges come from code and are marked "(code)". "Content exit" means a link inside
`<main>` or the breadcrumb that goes to another route of this site (external links, the
shell and in-page `#anchors` are not counted).

## 1. The navigation surfaces

| Surface | Where | What it holds |
| --- | --- | --- |
| Announcement bar | Above the header. Every width on `/` and `/industrias`; hidden under 40 rem elsewhere. Dismissible (`path.announcement.v1`) | One link: "Nuevo · Tracker de candidaturas →" (`/candidaturas`) |
| Header, 1280 px | Sticky | Brand ("Path", `/`); three hover/click menus: **Industrias** (6 industries, "Pronto" badge on the 3 preparing, plus "Ver todas las industrias"), **Herramientas** (8 tools with a one-line text) and **Recursos** (first four prep guides, "Todas las guías de preparación", "Biblioteca de recursos"); search pill "Buscar" (`Ctrl K`); then "Registrarse", "Iniciar sesión" and the dark button **"Empezar" (→ `/encaje`)** |
| Header, 375 px | Sticky | Brand, a search icon and a "Menú" button only. The three buttons and the three menus are hidden |
| Phone menu | Full-screen popover from "Menú" (375 px; present in the DOM at every width) | The same three groups as one flat list (25 links), then "Empezar", "Registrarse", "Iniciar sesión" at the bottom (the 25 includes the brand link) |
| Bottom bar | 375 px only (`< 768 px`); hides while scrolling down | "Inicio", "Industrias", "Herramientas" (opens a sheet with the 8 tools), "Candidaturas", "Buscar" (opens the palette). It never links to "Recursos" or "Preparación" |
| Palette | `Ctrl K` / header search / bottom-bar "Buscar" | 26 items at rest in 5 groups: Herramientas (8), Industrias (7), Preparación (8: all six prep guides, the index and "Biblioteca de recursos"), Cuenta ("Entrar o crear cuenta", "Mi cuenta"), Acciones ("Copiar enlace de esta página"). While typing it also finds the 22 guide chapters ("Guías de industria", e.g. "Consultoría: Proceso de selección") |
| Footer | Every page, both widths | Five columns of links: Industrias (6), Herramientas (9, the only list with "Empieza aquí"), Preparación (3), Cuenta (2), Legal (4); plus "Quién hay detrás" and GitHub |
| Breadcrumb | Industry hubs, chapters, `/preparacion`, `/preparacion/[guia]`, `/recursos` | "Inicio / Industrias / Consultoría / …" Tool pages and `/contribuir`, `/legal/*`, `/entrar` have none |
| In-page | Guide chapters | Left sidebar of the industry's chapters ("Resumen" + sections), "Anterior / Siguiente" pager, "Related" block (prep guides and other industries), table of contents |

### Destination × surface (signed out)

`x` = linked from that surface, `·` = not. "Otras págs." = number of other pages (not the home) that
link to it in the default state. `Hd menús` = any of the three dropdowns, `Hd botones` = "Registrarse /
Iniciar sesión / Empezar" and the brand.

| Destination | Hd menús | Hd botones | Menú móvil | Barra inf. | Hoja Herr. | Pie | Paleta | Aviso | Home | Otras págs. |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | · | x | x | x | · | x | · | · | · | 37 |
| `/industrias` | x | · | x | x | · | · | x | · | x | 29 |
| `/preparacion` | x | · | x | · | · | x | x | · | x | 6 |
| `/recursos` | x | · | x | · | · | x | x | · | · | 3 |
| `/empezar` | · | · | · | · | · | x | · | · | · | 0 |
| `/diagnostico` | x | · | x | · | x | x | x | · | · | 3 |
| `/encaje` | x | x | x | · | x | x | x | · | x | 2 |
| `/cv` | x | · | x | · | x | x | x | · | x | 0 |
| `/practica` | x | · | x | · | x | x | x | · | x | 0 |
| `/candidaturas` | x | · | x | x | x | x | x | x | x | 1 |
| `/semana` | x | · | x | · | x | x | x | · | · | 0 |
| `/ofertas` | x | · | x | · | x | x | x | · | x | 0 |
| `/calendario` | x | · | x | · | x | x | x | · | x | 0 |
| `/contribuir` | · | · | · | · | · | x | · | · | · | 0 |
| `/entrar` | · | x | x | · | · | x | x | · | · | 1 |
| `/cuenta` | · | · | · | · | · | x | x | · | · | 0 |
| `/legal/privacidad` | · | · | · | · | · | x | · | · | · | 3 |

Reading the matrix:

- `/empezar` and `/contribuir` appear only in the footer. `/empezar` is not in the palette (a search for
  "empezar" returns nothing) and nothing links to it from any page signed out. `/cuenta/alertas` is
  not in any surface at all (see 3).
- `/semana` is in every tool list but no page links to it (the home does not). In code, `/cuenta` links
  to it (account card "Ver mi semana").
- `/cv`, `/practica`, `/ofertas` and `/calendario` are linked from the home and the tool lists and from no
  other page (the matrix shows 0 under "Otras págs.").
- `/candidaturas` is the only tool in the bottom bar and the only one in the announcement bar.
- `/recursos` is reachable from the header "Recursos" menu, phone menu, footer, palette and three
  chapter pages ("Recursos"); not from the bottom bar or home.
- "Empezar" in the header leads to `/encaje`, not to `/empezar`.

## 2. Route table: entry points and exits

Generated from the crawl (`scripts/ux/tables.mjs`). Shell entry points are surfaces from section 1.
"Pages that link here" counts source pages with a link in `<main>`/breadcrumb (examples first).
"Content exits" are in the default state of the page, signed out, before using the tool; see 2.1.
The 22 guide chapters are summarised in 2.2.

| Route | Shell entry points | Pages that link here | Content exits (default state) |
| --- | --- | --- | --- |
| `/` | Hd:botones, Menú móvil, Barra inf., Pie | 37: `/industrias/consultoria`, `/industrias/inteligencia-artificial`, `/preparacion`, `/preparacion/cv-y-carta`, … | 14: `/industrias`, `/encaje`, `/preparacion`, `/calendario`, `/candidaturas`, … |
| `/industrias` | Hd:Industrias, Menú móvil, Barra inf., Paleta | 30: `/`, `/industrias/consultoria`, `/industrias/inteligencia-artificial`, `/empezar`, … | 14: `/industrias/consultoria`, `/industrias/banca-de-inversion`, `/industrias/big-law`, `/industrias/inteligencia-artificial`, `/industrias/data-science`, … |
| `/industrias/consultoria` | Hd:Industrias, Menú móvil, Pie, Paleta | 18: `/`, `/industrias`, `/industrias/inteligencia-artificial`, `/preparacion/cv-y-carta`, … | 15: `/`, `/industrias`, `/industrias/consultoria/como-funciona`, `/industrias/consultoria/el-trabajo`, `/industrias/consultoria/empresas`, … |
| `/industrias/inteligencia-artificial` | Hd:Industrias, Menú móvil, Pie, Paleta | 7: `/`, `/industrias`, `/preparacion/cv-y-carta`, `/industrias/data-science`, … | 8: `/`, `/industrias`, `/industrias/consultoria`, `/preparacion/entrevistas-tecnicas`, `/preparacion/cv-y-carta`, … |
| `/preparacion` | Hd:Recursos, Menú móvil, Pie, Paleta | 7: `/`, `/preparacion/cv-y-carta`, `/preparacion/entrevistas-de-caso`, `/preparacion/entrevistas-tecnicas`, … | 7: `/`, `/preparacion/entrevistas-de-caso`, `/preparacion/entrevistas-tecnicas`, `/preparacion/pruebas-de-modelizacion`, `/preparacion/assessment-centres`, … |
| `/preparacion/cv-y-carta` | Paleta | 11: `/industrias/consultoria`, `/industrias/inteligencia-artificial`, `/preparacion`, `/industrias/data-science`, … | 15: `/`, `/preparacion`, `/industrias/consultoria/proceso`, `/industrias/banca-de-inversion/proceso`, `/industrias/big-law/proceso`, … |
| `/recursos` | Hd:Recursos, Menú móvil, Pie, Paleta | 3: `/industrias/consultoria/recursos`, `/industrias/banca-de-inversion/recursos`, `/industrias/big-law/recursos` | 2: `/`, `/industrias/consultoria/caso-practico` |
| `/empezar` | Pie | 0 | 4: `/diagnostico`, `/industrias`, `/encaje`, `/candidaturas` |
| `/diagnostico` | Hd:Herramientas, Menú móvil, Hoja Herram., Pie, Paleta | 3: `/industrias`, `/empezar`, `/semana` | 0 |
| `/encaje` | Hd:Herramientas, Hd:botones, Menú móvil, Hoja Herram., Pie, Paleta | 3: `/`, `/empezar`, `/semana` | 1: `/entrar` |
| `/cv` | Hd:Herramientas, Menú móvil, Hoja Herram., Pie, Paleta | 1: `/` | 0 |
| `/practica` | Hd:Herramientas, Menú móvil, Hoja Herram., Pie, Paleta | 1: `/` | 1: `/industrias/consultoria/proceso` |
| `/candidaturas` | Hd:Herramientas, Menú móvil, Barra inf., Hoja Herram., Pie, Aviso, Paleta | 2: `/`, `/empezar` | 0 |
| `/semana` | Hd:Herramientas, Menú móvil, Hoja Herram., Pie, Paleta | 0 | 2: `/diagnostico`, `/encaje` |
| `/ofertas` | Hd:Herramientas, Menú móvil, Hoja Herram., Pie, Paleta | 1: `/` | 0 |
| `/calendario` | Hd:Herramientas, Menú móvil, Hoja Herram., Pie, Paleta | 1: `/` | 0 |
| `/contribuir` | Pie | 0 | 0 |
| `/entrar` | Hd:botones, Menú móvil, Pie, Paleta | 1: `/encaje` | 0 |
| `/alertas/baja` | - | 0 | 1: `/` |
| `/legal/aviso-legal` | Pie | 1: `/legal/privacidad` | 3: `/legal/terminos`, `/legal/privacidad`, `/legal/cookies` |
| `/legal/cookies` | Pie | 2: `/legal/aviso-legal`, `/legal/privacidad` | 1: `/legal/privacidad` |
| `/legal/privacidad` | Pie | 3: `/legal/aviso-legal`, `/legal/cookies`, `/legal/terminos` | 2: `/legal/aviso-legal`, `/legal/cookies` |
| `/legal/terminos` | Pie | 1: `/legal/aviso-legal` | 1: `/legal/privacidad` |
| `/industrias/data-science` | Hd:Industrias, Menú móvil, Pie, Paleta | 7: `/`, `/industrias`, `/industrias/inteligencia-artificial`, `/preparacion/cv-y-carta`, … | 8: `/`, `/industrias`, `/industrias/consultoria`, `/preparacion/entrevistas-tecnicas`, `/preparacion/cv-y-carta`, … |
| `/industrias/private-equity` | Hd:Industrias, Menú móvil, Pie, Paleta | 7: `/`, `/industrias`, `/industrias/consultoria`, `/preparacion/cv-y-carta`, … | 7: `/`, `/industrias`, `/industrias/consultoria`, `/preparacion/entrevistas-de-caso`, `/preparacion/pruebas-de-modelizacion`, … |
| `/industrias/banca-de-inversion` | Hd:Industrias, Menú móvil, Pie, Paleta | 19: `/`, `/industrias`, `/industrias/consultoria`, `/industrias/inteligencia-artificial`, … | 14: `/`, `/industrias`, `/industrias/banca-de-inversion/como-funciona`, `/industrias/banca-de-inversion/empresas`, `/industrias/banca-de-inversion/el-trabajo`, … |
| `/industrias/big-law` | Hd:Industrias, Menú móvil, Pie, Paleta | 12: `/`, `/industrias`, `/preparacion/cv-y-carta`, `/preparacion/assessment-centres`, … | 14: `/`, `/industrias`, `/industrias/big-law/como-funciona`, `/industrias/big-law/empresas`, `/industrias/big-law/el-trabajo`, … |
| `/preparacion/entrevistas-de-caso` | Hd:Recursos, Menú móvil, Paleta | 8: `/industrias/consultoria`, `/preparacion`, `/preparacion/cv-y-carta`, `/industrias/private-equity`, … | 11: `/`, `/preparacion`, `/industrias/consultoria/estrategia`, `/industrias/consultoria/proceso`, `/industrias/consultoria/caso-practico`, … |
| `/preparacion/entrevistas-tecnicas` | Hd:Recursos, Menú móvil, Paleta | 9: `/industrias/inteligencia-artificial`, `/preparacion`, `/preparacion/cv-y-carta`, `/industrias/data-science`, … | 10: `/`, `/preparacion`, `/industrias/banca-de-inversion/proceso`, `/preparacion/entrevistas-de-caso`, `/preparacion/pruebas-de-modelizacion`, … |
| `/preparacion/pruebas-de-modelizacion` | Hd:Recursos, Menú móvil, Paleta | 8: `/preparacion`, `/preparacion/cv-y-carta`, `/industrias/private-equity`, `/industrias/banca-de-inversion`, … | 9: `/`, `/preparacion`, `/industrias/banca-de-inversion/proceso`, `/preparacion/entrevistas-de-caso`, `/preparacion/entrevistas-tecnicas`, … |
| `/preparacion/assessment-centres` | Hd:Recursos, Menú móvil, Paleta | 9: `/industrias/consultoria`, `/preparacion`, `/preparacion/cv-y-carta`, `/industrias/banca-de-inversion`, … | 11: `/`, `/preparacion`, `/industrias/banca-de-inversion/proceso`, `/industrias/big-law/proceso`, `/preparacion/entrevistas-de-caso`, … |
| `/preparacion/networking` | Paleta | 6: `/industrias/inteligencia-artificial`, `/preparacion`, `/industrias/data-science`, `/industrias/big-law`, … | 15: `/`, `/preparacion`, `/industrias/consultoria/personas`, `/industrias/banca-de-inversion/personas`, `/industrias/big-law/personas`, … |

### 2.1 Exits that only exist after using a tool

| Page | After | New exits |
| --- | --- | --- |
| `/diagnostico` | Answering the eight questions (checked) | Top three results: `/industrias/<slug>` ("Leer la guía de …", "Guía de …") and, per code, `/ofertas?industria=<slug>` ("Ver ofertas de …") |
| `/encaje` | Loading a fictional TXT CV (checked) | Chapters of live guides and **six prep stubs**: buttons "Empezar: Guía: Entrevistas de caso (…)", "Empezar: Guía: Entrevistas técnicas (…)" and "Empezar: Guía: Pruebas de modelización (…)" (all in "En preparación"), "Consultoría: el trabajo", "Banca de inversión: el trabajo", "…: proceso de selección"; postings (external); "Crea una cuenta". No link to `/cv`, `/practica`, `/candidaturas` or `/calendario` |
| `/cv` | A review is shown (code) | "CV y carta de presentación" → `/preparacion/cv-y-carta` (a stub) |
| `/practica` | Choosing a mode (code, `lib/practice/modes.ts`) | The mode text links to `/industrias/consultoria/proceso` ("Cómo es el proceso en consultoría", visible by default), `/industrias/consultoria/caso-practico` and `/industrias/banca-de-inversion/como-funciona` |
| `/candidaturas` | Adding an application (form fields: `firm`, `role`, `applied_on`, `next_step`, `next_step_on`, `url`) | Only the external `url` the user typed. No link to `/calendario`, `/practica`, `/semana` or guides |
| `/ofertas` | Postings loaded (code) | External original ad; "Añadir a candidaturas" button, which shows a toast without a link to `/candidaturas` |
| `/semana` | Data present (code) | Cards with "Abrir candidaturas", "Ver ofertas", "Practicar entrevistas", "Elegir una guía", "Hacer el diagnóstico", "Ver la web oficial" (external) |
| `/empezar` | All four steps done | "Ver ofertas" and "Practicar entrevistas" |
| `/calendario` | Always | External source and `.ics` download only |

Account edges (code, signed in): `/cuenta` → `/semana` ("Ver mi semana"), `/empezar` ("Tu camino"),
`/candidaturas`, `/cuenta/alertas`, `/encaje`, `/diagnostico`, `/calendario`, `/cuenta/exportar`
(download), `/` (after sign-out). `/cuenta` redirects to `/cuenta/bienvenida` until onboarding is done,
which redirects back to `/cuenta`. `/auth/callback` → `/cuenta`.

### 2.2 Guide chapters (22 pages)

Every chapter of the three live guides has the same shell entries (palette only; the header Industrias
menu stops at the hub) and the same in-content structure: breadcrumb (Inicio, Industrias, hub, page),
section sidebar (all chapters of that industry), pager (previous/next), "Related" block (prep guides
and other industries), plus MDX cross-links. Each chapter is linked from 7 to 12 other pages. Tools that link into chapters: `/practica` (three chapters, see 2.1), `/encaje` after a CV ("el trabajo" and "proceso" chapters of consulting and banking), the quiz result (hubs). **No chapter, hub or prep guide links to any tool**: none of the 22 chapters, the six hubs or the six prep guides
links to `/encaje`, `/cv`, `/practica`, `/candidaturas`, `/calendario`, `/ofertas`, `/semana` or
`/diagnostico` (only `/recursos?industria=…` from each "Recursos" chapter). The three "preparing"
hubs link to `/` , `/industrias`, `/industrias/consultoria` and the prep guides.

## 3. Orphans, dead ends, duplicates, dangling

### 3.1 Orphans (no inbound link from any surface or page)

| Route | Note |
| --- | --- |
| `/alertas/baja` | Expected: it is opened only from the unsubscribe link in alert emails |
| `/dev/ui`, `/dev/art` | Served in production, linked from nowhere |
| `/cuenta/alertas` | Not seen by the crawl (signed out), but in code it is linked **only** from the `/cuenta` "Alertas" card and from `/entrar?next=/cuenta/alertas`. Nothing public (home, `/ofertas`, `/encaje`) links to it; `/encaje` says "Crea una cuenta para guardarlo y recibir alertas." and links to `/entrar?modo=crear` |

### 3.2 Reachable only from the shell (no link in any content page)

| Route | From |
| --- | --- |
| `/empezar` | Footer only |
| `/contribuir` | Footer only |
| `/semana` | Header "Herramientas" menu, phone menu, tools sheet, footer, palette (the home page does not link to it) |
| `/preparacion/cv-y-carta`, `/preparacion/networking` | Palette and `/preparacion` and content pages; not in any menu (the header menu lists four of the six prep guides) |
| `/diagnostico` | Menus, footer, palette, plus three content links (`/industrias` "Haz el test", `/empezar`, `/semana`); not on the home page |

### 3.3 Dead ends (no content exit to another route in the default state)

`/diagnostico` (before the result), `/cv` (until a review), `/candidaturas`, `/ofertas`,
`/calendario`, `/contribuir`, `/entrar`, `/dev/ui`, `/dev/art`. **`/encaje` has one**: "Crea una
cuenta" (before a CV; after one it links to guide chapters and prep stubs, see 2.1). Legal pages only
link to each other. `/alertas/baja` links to `/` only. "Dead end" = the user must go back to the
shell: none of the tools offers "what next" (the next stage) once you finish, except `/empezar` and
`/semana`.

### 3.4 Duplicates: same destination, different labels

Counts are links on all surfaces and pages.

| Destination | Labels (count of links) |
| --- | --- |
| `/encaje` | "Empezar" (header button, phone menu: 2 surfaces), "Encaje" (menu, sheet, footer, palette, tools), "Mi encaje" (home hero), "Probar Encaje →" (home route stop, closing band, tools CTA, `/empezar`), "Completar mi perfil →" (`/semana`) |
| `/industrias` | "Industrias" (menu, bottom bar, footer, hero row, 404), "Ver todas las industrias" (menu), "Todas las industrias" (palette), "Explora industrias" and "Ver las industrias →" (route stop), "Ver el mapa de industrias →", "Explorar industrias →", "Elegir una guía →" (`/empezar`) |
| `/preparacion` | "Preparación" (breadcrumbs, 6), "Todas las guías de preparación" (menu, phone, palette), "Guías de preparación" (footer), "Procesos de selección" (home hero), "Abrir las guías →" (home route stop) |
| `/recursos` | "Recursos" (breadcrumbs, menu), "Biblioteca de recursos" (menu link, footer, palette) |
| `/candidaturas` | "Candidaturas" (menu, bottom bar, footer, palette, 404), "Nuevo · Tracker de candidaturas →" (announcement), "Abrir Candidaturas →" (home), "Abrir candidaturas →" (`/empezar`, `/semana`) |
| `/calendario` | "Calendario" (menu, footer, palette), "Eventos cerca de mí" (home hero), "Ver el calendario →" (home route stop, tools CTA), route stop title "Eventos y networking" |
| `/practica` | "Práctica con IA" (menus, footer, palette), "Practicar una entrevista →" (home route stop under "Entrevistas"), "Empezar a practicar→" (tools CTA), "Practicar entrevistas" (`/empezar`) |
| `/cv` | "Revisar CV" (menus, footer, palette), "Revisar mi CV→" (home tools CTA) |
| `/diagnostico` | "Diagnóstico" (menus, footer, palette, 404), "Hacer el diagnóstico →" (`/empezar`, `/semana`), "Haz el test" (`/industrias`) |
| `/entrar` | "Iniciar sesión" (header, phone menu), "Entrar o crear cuenta" (footer, palette), tabs "Entrar" / "Crear cuenta" |
| `/entrar?modo=crear` | "Registrarse" (header, phone menu), "Crear cuenta" (tab), "Crea una cuenta" (`/encaje`) |
| `/semana` | "Mi semana" (all surfaces), "Ver mi semana" (cards, code) |

Same label, different destinations: **"Empezar"** → `/encaje` (header, phone menu), `/empezar` ("Empezar" button in the
`/semana` empty card); "Empieza por «…»" is the first chapter of a guide.

### 3.5 Dangling targets

| Target | What happens |
| --- | --- |
| `/preparacion/<guia>` (six) | Resolve (200) but all render "En preparación" with no body, only "Dónde la tratan las guías de industria" and resources. Linked from the header Recursos menu (four), home hero, route stop, palette, every guide's "Related", `/encaje` skill-gap buttons, chapter text |
| `/preparacion/cv-y-carta` | Same stub; linked from the CV review (`CV_GUIDE`), `big-law/proceso.mdx` line 38 and industry hubs. Not in the sitemap |
| `/industrias/inteligencia-artificial`, `/data-science`, `/private-equity` | 200 hub stubs ("En preparación"); chapter URLs under them return 404. Linked from every menu, the footer, palette, home cards |
| `/cuenta/encaje` | Redirect 308 → `/encaje` (`next.config.mjs`). No page links to it now (the only reference is a comment in `src/app/dev/encaje/page.tsx`). The folder `src/app/(account)/cuenta/encaje/` is dead code |
| `/cuenta` (footer "Mi cuenta", palette "Mi cuenta") | Signed out: 307 → `/entrar?next=%2Fcuenta`; signed in: works. The label does not say "sign in first" |
| `/cuenta/exportar` | Signed out: 307 → `/entrar`; the handler's 401 is never reached from a browser |
| `/?cuenta=eliminada` | Landing after deleting an account; the parameter is not read, no message |
| "Eventos cerca de mí" (home hero) → `/calendario` | No city filter exists; the page filters by industry |
| `/dev/encaje`, `/dev/home-v7` | 404 in production (guarded) |

### 3.6 Phone versus desktop

- `main` links are identical at both widths except `/recursos` (the 15 filter chips are behind a
  "Filtros" disclosure at 375 px, so 15 links are hidden).
- Reaching a tool: 1280 px = hover or click a header menu; 375 px = bottom bar "Herramientas" sheet,
  or "Menú" (full list), or the palette. The three are three different layouts of the same list.
- Only on the phone bar: "Candidaturas" as a top-level destination and "Inicio". Only in the desktop
  header: the "Recursos" dropdown with prep guides and "Empezar" visible without opening anything.
  On the phone the "Empezar", "Registrarse" and "Iniciar sesión" buttons are only inside "Menú".
- The announcement bar is hidden on tool pages under 40 rem (but visible on `/` and `/industrias`).

## Recommendations (opinion, for Phase 1)

- Treat `/empezar`, `/semana` and `/cuenta/alertas` as first-class entry points or retire them: today
  each is reachable from one surface or none. Decide where "next step" lives so tools stop being dead ends
  (the `/encaje` skill-gap block and the quiz result are the only places that already hand you on).
- Make the guides point to tools (the chapter "Proceso de selección" → "Practica un caso" / "Encaje") and
  make tools point back to the guides that exist, not to the stubs.
- Pick one label per destination from the duplicate table; keep the longer phrase as the page heading
  and the short noun in menus.
- Remove or hide the stub destinations (six prep guides, three preparing hubs) from primary surfaces
  until they exist, or label the links ("Pronto") the way the Industrias menu already does.
- Show the signed-in state in the header (a "Mi cuenta" link in place of "Registrarse / Iniciar
  sesión") and add a public pointer to alerts from `/ofertas`.
- Delete the dead `src/app/(account)/cuenta/encaje` folder and guard `/dev/ui`, `/dev/art`.
