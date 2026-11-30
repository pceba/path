# Navigation, usability and UX: plan for orchestrator 4

Written 2026-11-30 by orchestrator 3 (Claude Opus 5.5) at Pablo's request: "piensa en cómo mejorar
la navegación, usabilidad y UX del programa; vamos a diseñar diagramas de navegación y a
organizar toda la app". The visual layer is done (v8 home + Phase 3 roll-out, live). This round
is about **structure**: what the app is made of, how people move through it, what each thing is
called, and what the next step is on every screen.

## 1. Where we are (2026-11-30, live at https://pathcareers.app, `main` = `bbc2aa6`)

**Pages** (`src/app/(public)` and `(account)`):

| Area        | Routes                                                                                                                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Home        | `/`                                                                                                                           |
| Industries  | `/industrias`, `/industrias/[slug]`, `/industrias/[slug]/[seccion]` (6 industries, 3 with full guides, 3 "en preparación")    |
| Preparation | `/preparacion`, `/preparacion/[guia]`, `/recursos`                                                                            |
| Tools       | `/empezar`, `/diagnostico`, `/encaje`, `/cv`, `/practica`, `/candidaturas`, `/semana`, `/ofertas`, `/calendario`              |
| Account     | `/entrar` (`?modo=crear`), `/cuenta`, `/cuenta/alertas`, `/cuenta/bienvenida`, `/cuenta/exportar` (download), `/alertas/baja` |
| Other       | `/contribuir`, `/legal/{aviso-legal,cookies,privacidad,terminos}`                                                             |

**Navigation today** (`src/components/ui/site-data.ts`, `Header.tsx`, `BottomBar.tsx`, `Footer.tsx`):

- Header: Industrias, Herramientas, Recursos menus; search (Ctrl K palette); Registrarse, Iniciar
  sesión, **Empezar** (goes to `/encaje`, placeholder: Pablo will define it). Announcement bar
  "Nuevo: Tracker de candidaturas".
- `TOOLS` (8): Encaje, Revisar CV, Diagnóstico, Candidaturas, Mi semana, Práctica con IA, Ofertas,
  Calendario. `NAV_LINKS`: Industrias, Preparación, Recursos, Ofertas.
- Phone bottom bar: Inicio, Industrias, Herramientas, Candidaturas, Buscar.
- Footer groups: Herramientas (9 incl. "Empieza aquí"), Preparación (3), Cuenta (2), Legal (4), plus
  "Quién hay detrás".
- Home: hero entry list (Industrias, Mi encaje, Procesos de selección, Eventos cerca de mí), route
  section with six stops (Explora industrias, Prepárate, Eventos y networking, Encaja tu perfil,
  Aplica y sigue tus candidaturas, Entrevistas), industries, tools tabs, CTA.

## 2. Problems already visible (starting hypotheses, verify them)

1. **Naming drifts**: "Encaje" / "Mi encaje" / "Tu encaje" / "Probar Encaje"; "Preparación" /
   "Procesos de selección" / "Guías de preparación"; "Recursos" / "Biblioteca de recursos";
   "Semana" / "Mi semana"; "Empezar" (button to `/encaje`) vs "Empieza aquí" (`/empezar`).
2. **Two front doors for beginners**: `/empezar` and `/diagnostico` overlap, and the header
   "Empezar" points to neither. No single "start here" path.
3. **Flat tool list**: eight tools with no grouping by the user's stage (explore, prepare, apply,
   interview). The home's six-stop route is the best model we have, but the nav does not use it.
4. **Same thing in several places**: Ofertas is both a nav link and a tool; Candidaturas is in the
   tools menu, the bottom bar and the announcement.
5. **Dead or dangling routes**: `/cuenta/encaje` (redirected to `/encaje` in `next.config.mjs`,
   folder still there); "Eventos cerca de mí" opens `/calendario` without a city filter;
   `/preparacion/cv-y-carta` has no content.
6. **Local vs account data** is unclear: tools keep data in the browser, the account syncs some of
   it; users are not told what is saved where, or why to sign up.
7. **Wayfinding inside sections**: breadcrumbs sit above the PageHeader; industry guides have
   their own index; tools have no "what next" link to the following stage.
8. **Mobile**: bottom bar + header menu + palette are three navigation systems on a phone.

## 3. Process (proposed; Pablo approves each phase)

### Phase 0: audit (read-only sessions, can run in parallel, no code)

- **A1 Inventory and flows**: every route, its entry points (who links to it), exits (what it links
  to), auth state, data it reads/writes (localStorage keys, Supabase tables). Output
  `docs/ux/inventory.md` + a link graph (which pages are orphans or dead ends).
- **A2 Heuristic and task audit**: run 5 key tasks as a first-time student at 1280 and 375 px
  (pick an industry and read its guide; check my CV against offers; prepare a case interview; track
  an application; set an alert), screenshot each step, count clicks, note friction. Use the
  `design-critique` and `accessibility-review` skills. Output `docs/ux/audit.md`.

### Phase 1: diagrams and decisions (orchestrator with Pablo)

Use the `diagram-design` skill (HTML/SVG, palette C). Present each as options with a one-line
why and a recommendation (see the memory note: concept-led options land, literal drawings do not):

1. **Sitemap / information architecture**: today vs proposed (tree).
2. **Navigation model**: header, phone, footer, in-page next steps; who owns which link.
3. **Core user journeys** (swimlane or journey map): first visit, "I have a CV", "I have an
   interview next week", returning user with an account.
4. **Naming table**: one name per concept, used everywhere (route, menu, heading, button).
5. **What "Empezar" does** (Pablo said he would define it): onboarding flow options.

Record the choices in `docs/design/nav-ux-decisions.md`, commit.

### Phase 2: implementation sessions (after Phase 1, parallel by ownership)

Likely streams: N1 IA and routes (renames, redirects, removing dead routes, sitemap), N2 navigation
components (header, bottom bar, footer, palette, breadcrumbs), N3 journeys (start flow, "next step"
blocks on every tool, cross-links), N4 copy pass (naming table applied, `ux-copy` skill), N5 tests
(e2e journeys as specs). Briefs in `docs/briefs/nav_<id>.md`, same format as
`docs/briefs/p3_rollout.md`.

### Phase 3: verify and ship

`npm run verify`, push, CI green (all jobs), Vercel, live smoke, screenshots, PROGRESS.

## 4. Also open (from orchestrator 3)

- **CI `supabase-rls` is red** only in the signed-in axe step (`e2e/a11y-signed-in.spec.ts`), a
  spec that never passed: it asserts `/cuenta/encaje` (now a redirect), `/cuenta/exportar` returned
  no `attachment`, `/cuenta` and `/cuenta/alertas` did not render for the seeded user, and desktop
  and phone projects sign in the same seeded user in parallel (`invalid_credentials`). Fix it
  first or in N5; it needs CI iterations (no Docker locally). Other CI jobs are green.
- Hero question for Pablo: the cascade word reserves two lines, so short words leave air above the
  lead (notably 375 px). Option: "IA" instead of "inteligencia artificial" in the hero only.
- Leftovers: `EmptyArt` still used by cv-review, library, match, practice (move to `RouteArt`);
  promote `tool-steps` to a ui primitive; `Segmented` 1 px overflow at 343 px; `docs/ownership.md`
  stale; LHCI perf `warn`; `big-law/proceso.mdx:5`.
