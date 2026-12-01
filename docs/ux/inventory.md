# UX inventory: routes, names, data (A1, nav/UX Phase 0)

Facts only. Opinions are in the last section, "Recommendations". UI copy is quoted in Spanish exactly
as rendered. Companion file: `docs/ux/link-graph.md` (who links where) and
`docs/ux/link-graph.json` (the raw graph).

**How this was made.** Code read (`src/app`, `next.config.mjs`, `content/catalog.ts`,
`src/components/ui/site-data.ts`, nav and tool components) and checked against a production build of
this branch (`next build`, Next 16.4.6, then `next start -p 5110`), crawled with Playwright at 1280 and
375 px (`scripts/ux/`). The local server has **no Supabase and no postings**, so these states were not
seen in the browser and come from code: signed-in pages (`/cuenta*`), the Supabase-backed tracker and
week, the postings in `/ofertas` and `/encaje`. Where that matters it says "(code)".

## 1. Route inventory

Page types: **landing** (entry page that points elsewhere), **reading** (long text with sources),
**tool** (you operate it), **listing** (browse and filter), **form**, **account**, **legal**,
**system**. Auth: **public** works signed out and the page does not change with a session;
**either** works for both and renders differently; **in** needs a session.
"Primary action" is the first interactive element above the fold at 1280 / 375 px
(`scripts/ux/primary.mjs`).

### 1.1 Public pages

| Route | Purpose | Type | Auth | Eyebrow / H1 as rendered | Primary action above the fold | Reads / writes |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | Product front door: hero, logo wall, six-stop route, industries, tools tabs, closing band | landing | public | no eyebrow / "Path te ayuda a construir tu carrera en" + a rotating word (first: "consultoría") | No button. Four index rows: "Industrias", "Mi encaje", "Procesos de selección", "Eventos cerca de mí" (1280); two of them at 375 | Reads `content/catalog.ts`. Writes `path.announcement.v1` when the bar is dismissed |
| `/industrias` | Map of the six industries, filter by "Todas 6 / Con guía 3 / Próximamente 3", compare two or three side by side | landing | public | "El mapa" / "Seis industrias, cada una con su guía." | Filter buttons, then the industry cards. Compare is further down; "¿No sabes cuál?" → `/diagnostico` ("Haz el test") | Catalog and `src/lib/compare/data.ts`. Compare selection is React state only (not stored) |
| `/industrias/[slug]` (6) | Industry hub: guide index (live) or a stub (preparing) | reading | public | live: "Guía de industria" / industry name. Preparing: "En preparación" / industry name | Live: "Empieza por «Cómo funciona» →". Preparing: none (a link to the consulting guide in the text) | Catalog, `content/industrias/<slug>/meta.ts` (reviewer, dates, sources). Nothing written |
| `/industrias/[slug]/[seccion]` (22) | One chapter of a live guide (7 sections plus 1 segment for consulting) | reading | public | "Consultoría, sección 4 de 7" (or "Segmento de …") / page title | "Copiar enlace"; breadcrumb and section sidebar (the reading rail) | MDX in `content/industrias/<slug>/*.mdx`. Nothing written. Preparing industries have no chapter pages (404) |
| `/preparacion` | Index of six cross-industry prep guides, with search, "Guardados", industry filter | listing | public | "Guías transversales" / "Preparación" | Search box "Buscar una guía"; "Guardados 0" | Catalog. Reads and writes `path.saved.v1` (saved guides and resources) |
| `/preparacion/[guia]` (6) | Where a prep guide is used (which industry pages treat it), plus resources | reading | public | **All six** show "En preparación" / guide title; none has content (`hasContent: false`) | Breadcrumb; first row of "Dónde la tratan las guías de industria" | Catalog `pagesForPrep`, `resourcesFor`. Nothing written |
| `/recursos` | Library of 32 reviewed external resources, filter by industry and type, search, "Guardados" | listing | public | "Material revisado" / "Recursos" | Search "Buscar por título, editor o tema"; filter chips (collapsed behind "Filtros" at 375) | Catalog `RESOURCES`. Reads and writes `path.saved.v1`. URL params `industria`, `tipo` |
| `/empezar` | Four-step starter path: diagnóstico, guía, Encaje, candidatura | tool | public | "Empieza aquí" / "Cuatro pasos para arrancar" | "Hacer el diagnóstico →" (step 1), a "done" checkbox per step | Reads `carrera-web.profile.v1` (profile), `path.applications.v1`, writes `path.onboarding.v1` (ticks). When all four steps are done it ends with "Ver ofertas" and "Practicar entrevistas" |
| `/diagnostico` | Eight-question quiz, result = ranked industries | tool | public | "Herramientas" / "¿Qué industria encaja contigo?" | First radio group, "Siguiente" | Nothing stored: "No guardamos tus respuestas". Result links to `/industrias/<slug>` and `/ofertas?industria=` |
| `/encaje` | Upload a CV (PDF, DOCX, TXT), review what the Rust/WASM engine detects, ranked industries and postings, skill gaps | tool | either (works signed out; "signedIn" only changes the nudge) | "Herramientas" / "Tu encaje" | File chooser | WASM engine (`wasm-unsafe-eval` CSP on this route). Reads Supabase `postings` (anon, server). Reads and writes `carrera-web.profile.v1` and `path.encaje.profiles.v1` (up to 3 named profiles). CV text never leaves the browser |
| `/cv` | Section-by-section CV review by an LLM with the visitor's own key | tool | public | "Herramientas" / "Revisa tu CV, sección a sección." | File chooser (or "¿Prefieres pegar el texto?") | WASM reads the CV. BYOK: `path.byok.key.<provider>` (session or local), `path.byok.remember`. Optional `path.cvreview.v1` (feedback only). Calls Google, Anthropic or OpenAI from the browser |
| `/practica` | Interview practice with an LLM interviewer (case, technical, behavioural) and a rubric | tool | public | "Herramientas" / "Practica la entrevista antes de la entrevista." | Provider buttons "Gemini / Claude / OpenAI", key field, "Guardar clave", then "Empezar la práctica" | BYOK keys as above. Writes `path.practice.history.v1` (scores only, max 60). Conversation is not stored (downloadable) |
| `/candidaturas` | Kanban-style tracker of applications | tool | either: signed in → Supabase rows (`RemoteTracker`); signed out → `localStorage` (`LocalTracker`) | **"Herramienta"** (singular) / "Mis candidaturas" | "Añadir la primera" (empty state). On phones the add button is also a sticky action above the bottom bar | Signed out: `path.applications.v1`. Signed in: table `applications` (select, insert, update, delete) and the banner "Importarlas a mi cuenta" for local rows (code) |
| `/semana` | Up to five ranked things to do this week | tool | either (same split: remote applications if signed in) | **"Herramienta"** / "Mi semana" | "Hacer el diagnóstico →" (empty state) | Reads `carrera-web.profile.v1`, `path.applications.v1` or table `applications`, `path.saved.v1`, `path.onboarding.v1`, `content/calendario/programas.yaml`. Writes `path.week.v1` (ticks, reset every Monday) |
| `/ofertas` | Junior postings, filter and sort, link to the original ad | listing | public | "Ofertas" / "Ofertas junior en España" | Filter bar (hidden while there are no rows) | Supabase `postings` through PostgREST (anon, server, 30 min cache). Writes `path.ofertas.density.v1` (view density) and, with "Añadir a candidaturas", **always** `path.applications.v1` (local, even if signed in) |
| `/calendario` | Application windows of internship and graduate programmes, with the official source | tool | public | **"Herramienta"** / "Calendario de procesos" | Industry filter chips ("Todas", "Consultoría", …) | `content/calendario/programas.yaml` (dates are null on purpose). Downloads an `.ics` file |
| `/contribuir` | Call for industry professionals to review pages (GitHub issues) | landing | public | "Para profesionales" / "Ayúdanos a que las guías sean correctas" | "Revisar una página →" and "Proponer una fuente" (both open GitHub issue forms, external) | Nothing |
| `/legal/privacidad`, `/legal/terminos`, `/legal/cookies`, `/legal/aviso-legal` | Legal texts (a "Borrador" callout is shown) | legal | public | "Legal" / "Política de privacidad", "Términos de uso", "Política de cookies", "Aviso legal" | Cross-links between the four | Nothing |
| `/dev/ui`, `/dev/art` | Design-system and art showcases | system | **public in production** (HTTP 200; `robots` disallows `/dev/` only when indexing is on) | none / "Showcase de UI", "Showcase de arte" | none | Nothing |
| 404 (`not-found.tsx`) | Not found | system | public | "Error 404" / "No encontramos esa página" | "Ir al inicio" (accent), "Industrias", "Diagnóstico", "Candidaturas" | Nothing |
| Error boundary (`error.tsx`) | Render failure | system | public | "Algo ha fallado" / "Esta página no ha podido cargar" | "Reintentar", "Ir al inicio" | Nothing. Lead says "Lo que hayas guardado en este navegador sigue ahí." |

`/dev/encaje` and `/dev/home-v7` return 404 in production (`notFound()` when `NODE_ENV` is
`production`); `/dev/ui` and `/dev/art` have no such guard.

### 1.2 Account pages (`src/app/(account)`, signed-in states from code)

`src/proxy.ts` runs only on `/cuenta/:path*`: signed out, every one of them answers **307 →
`/entrar?next=<path>`** (checked in the build: also `/cuenta/exportar`, which does **not** reach its own 401).

| Route | Purpose | Type | Auth | Eyebrow / H1 | Primary action | Reads / writes |
| --- | --- | --- | --- | --- | --- | --- |
| `/entrar` and `/entrar?modo=crear` | Magic-link sign-in; create-account mode adds birth year (16+) and a confirmation checkbox | form | public (a signed-in visitor is not redirected away) | "Tu cuenta" / "Entrar" or "Crear cuenta" | Email field, "Enviarme el enlace" or "Crear mi cuenta"; tabs "Entrar" / "Crear cuenta" | Server action `requestMagicLink` → Supabase Auth (OTP email), sends `next`. Errors via `?error=`: email, anio, edad, config, servicio, limite |
| `/auth/callback` | Exchanges the magic-link code for a session | system (handler) | public | none | none | `exchangeCodeForSession`; redirects to `next` if it starts with `/cuenta`, else `/cuenta`; on failure `/entrar?error=servicio` |
| `/cuenta/bienvenida` | First-run onboarding: name, degree, year, sectors, terms | form | in (the page itself only checks that Supabase exists; the proxy guards it) | "Tu cuenta" / "Bienvenida" | "Guardar y continuar" | Writes `profiles`, `consents` (action `completeOnboarding`) |
| `/cuenta` | Account hub: "Tu semana", "Tu camino", Candidaturas, Alertas, Encaje, Diagnóstico, Calendario, "Tus datos", profile form, delete account | account | in; redirects to `/cuenta/bienvenida` until `profiles.onboarded_at` | "Mi Path" / "Hola, <name>" (or "Hola") | Cards with buttons: "Abrir mi tablero" / "Añadir la primera", "Gestionar alertas" / "Activar alertas", "Ver mis ofertas" / "Crear mi perfil" | Reads `profiles`, `applications`, `alert_subscriptions`; browser keys for the week/path/encaje cards. Writes `profiles`; `signOut`; `delete_my_account` RPC |
| `/cuenta/alertas` | Daily email alerts: consent (step 1), preferences (step 2), pause, delete | form | in | "Cuenta" / "Avisos por email" | "Continuar" (step 1), "Activar avisos" (step 2) | Writes `consents`, `alert_subscriptions`. Notice "Los envíos aún están en pruebas." while `ALERTS_LIVE` is not `true` |
| `/cuenta/exportar` | GDPR export, one JSON file `mis-datos.json` | system (download) | in (401 if called without a session; in practice the proxy redirects first) | none | none | Reads `profiles`, `consents`, `saved_items`, `applications`, `alert_subscriptions` |
| `/cuenta/encaje` | Old URL | redirect | public | none | none | `permanentRedirect("/encaje")` and, before that, a 308 in `next.config.mjs`. The page folder `src/app/(account)/cuenta/encaje/` is dead code |
| `/alertas/baja` | Unsubscribe confirmation opened from the email link | form | public (token in the URL) | "Avisos por email" / "¿Quieres darte de baja?", "Este enlace no es válido", "Listo, te hemos dado de baja" | "Sí, darme de baja" / "No, volver al inicio" | RPC `unsubscribe_alerts` (token). `Referrer-Policy: no-referrer` |
| `/alertas/baja/unsubscribe` | RFC 8058 one-click POST for mail clients (no GET) | system (handler) | public | none | none | Same RPC |

### 1.3 Files that are routes

`/sitemap.xml` (14 static routes plus live-industry pages plus prep guides with content; **omits**
`/empezar`, `/semana`, `/contribuir`, `/cv`), `/robots.txt` (everything disallowed unless
`NEXT_PUBLIC_INDEXABLE=true`; then it disallows `/cuenta/`, `/entrar`, `/api/`, `/dev/`),
`/manifest.webmanifest` (shortcuts: "Encaje", "Candidaturas", "Ofertas"), `/icon.svg`, and an
`opengraph-image` for `/` and for each of `/calendario`, `/candidaturas`, `/diagnostico`, `/encaje`,
`/industrias/[slug]`, `/ofertas`, `/practica`.

### 1.4 Redirects

Only one in `next.config.mjs`: `/cuenta/encaje` → `/encaje`, permanent. There are no other redirects
(no `/empieza`, `/herramientas`, `www` or old names). `/cuenta` and the other account routes redirect
signed-out visitors to `/entrar?next=…` (proxy). `/?cuenta=eliminada` is where account deletion lands;
nothing on the home reads that parameter (no confirmation message).

### 1.5 Guide pages (content catalog)

| Industry | Status | Sections (order) | Segment |
| --- | --- | --- | --- |
| Consultoría | live | como-funciona, el-trabajo, empresas, proceso, caso-practico, recursos, personas | estrategia ("Consultoría de estrategia") |
| Banca de inversión | live | como-funciona, empresas, el-trabajo, sueldos, proceso, recursos, personas | none |
| Big Law | live | como-funciona, empresas, el-trabajo, sueldos, proceso, recursos, personas | none |
| Inteligencia artificial, Data science, Private equity | preparing | none (hub stub only) | none |

Consulting has no "Sueldos" and has "Caso práctico"; the other two have "Sueldos" and no case page.
"El trabajo" and "Empresas" swap places in consulting. Prep guides (all stubs): Entrevistas de caso,
Entrevistas técnicas, Pruebas de modelización, Assessment centres, CV y carta de presentación,
Networking.

## 2. Naming census

One row per concept; every variant with where it appears. Counts and places come from the crawl
(`docs/ux/link-graph.json`) and the code. "Title tag" is `<title>` before the "| Path" suffix.

| Concept | Variants (where) |
| --- | --- |
| **The CV-to-industry/postings tool** (`/encaje`) | "Encaje": header "Herramientas" menu, phone Herramientas sheet, footer, palette, manifest shortcut, home tools tab and screenshot, account card title, `/empezar` text. "Tu encaje": H1 and title tag of the page, palette hint of "Mi cuenta" ("Tus datos y tu encaje"). "Mi encaje": home hero index row. "Encaje tu perfil": home route stop title. "Probar Encaje" / "Probar Encaje →": home route stop link, closing band, tools tab CTA, `/empezar` step 3 ("Prueba Encaje" as title). "Completar mi perfil →": `/semana` card. "Crear mi perfil", "Ver mis ofertas": `/cuenta` card buttons. "Elige tus industrias en Encaje": `/semana` item. **"Empezar": the header button (desktop and phone menu) links here.** |
| **The beginner path** (`/empezar`) | "Empieza aquí": footer link, title tag, eyebrow. "Cuatro pasos para arrancar": H1. "Tu camino": account card title, the `/semana` card mentions "el camino de cuatro pasos". "Empezar": button in the `/semana` empty card (→ `/empezar`) **and** header button (→ `/encaje`). "Empieza hoy": eyebrow of the closing band. Not in header menus, bottom bar, palette (a search for "empezar" finds nothing) or home. |
| **The quiz** (`/diagnostico`) | "Diagnóstico": header, footer, palette, sheet, 404 button, account card, `/semana` item. "¿Qué industria encaja contigo?": H1, title tag, palette hint. "Haz el diagnóstico" / "Hacer el diagnóstico →": `/empezar`, `/semana`. "Haz el test": `/industrias` compare band. |
| **Industry guides** (`/industrias*`) | Header menu "Industrias" with "Ver todas las industrias"; bottom bar "Industrias"; footer group "Industrias"; palette group "Industrias", "Todas las industrias" and "Guías de industria"; home hero row "Industrias", route stop "Explora industrias", links "Ver las industrias →", "Ver el mapa de industrias →", "Explorar industrias →"; `/empezar` step "Lee la guía de tu industria" with "Elegir una guía →" (to `/industrias`); `/industrias` eyebrow "El mapa", H1 "Seis industrias, cada una con su guía."; hub eyebrow "Guía de industria"; home cards "8 páginas con fuentes"; the compare block "Comparar". |
| **Selection-process prep** (`/preparacion`) | Header menu is called **"Recursos"** and its links are the prep guides; footer group "Preparación" with "Guías de preparación"; palette group "Preparación" with "Todas las guías de preparación"; home hero row "Procesos de selección"; home route stop "Prepárate" with link "Abrir las guías →"; page H1 "Preparación", eyebrow "Guías transversales", title tag "Preparación"; `NAV_LINKS` (unused, see below) "Preparación". The actual selection-process content lives in `/industrias/<x>/proceso` ("Proceso de selección"). |
| **The resource library** (`/recursos`) | Header menu **"Recursos"** (its "all" link: "Biblioteca de recursos"); footer "Biblioteca de recursos"; palette "Biblioteca de recursos"; page H1 "Recursos", eyebrow "Material revisado", title "Recursos", breadcrumb "Recursos"; in-guide chapter "Recursos" (`/industrias/<x>/recursos`). |
| **Application tracker** (`/candidaturas`) | "Candidaturas": header menu, bottom bar, footer, palette, 404 button, manifest, account card. "Mis candidaturas": H1 and title tag. "Tracker de candidaturas": announcement bar ("Nuevo"). "Abrir Candidaturas →", "Abrir candidaturas →": home, `/semana`, `/empezar`. "Añadir candidatura", "Añadir la primera", "Añadir a candidaturas": buttons. "Aplica y sigue tus candidaturas": home route stop. "tablero": account card "Abrir mi tablero". Eyebrow "Herramienta" (singular). |
| **Weekly plan** (`/semana`) | "Mi semana": header menu, sheet, footer, palette, H1, title tag. "Tu semana": account card and section H2. Eyebrow "Herramienta". Not in the bottom bar, home, `/empezar`. |
| **Interview practice** (`/practica`) | "Práctica con IA": header menu, sheet, footer, palette. "Practica la entrevista antes de la entrevista.": H1. "Práctica de entrevistas": title tag. "Practicar una entrevista →", "Empezar a practicar→", "Practicar entrevistas": home and `/empezar`. "Entrevistas": home route stop. |
| **CV review** (`/cv`) | "Revisar CV": header menu, sheet, footer, palette. "Revisa tu CV, sección a sección.": H1. "Revisa tu CV con IA": title tag. "Revisar mi CV→": home tools CTA. Not in the bottom bar. |
| **Postings** (`/ofertas`) | "Ofertas": header menu, sheet, footer, palette, manifest, eyebrow. "Ofertas junior en España": H1. "Ofertas junior": title tag. "Ver ofertas": CTA on home, `/empezar`, `/semana`. `NAV_LINKS` in `site-data.ts` has "Ofertas" as a main link, but it is not rendered anywhere (see 4.2). |
| **Calendar** (`/calendario`) | "Calendario": header menu, sheet, footer, palette, account card. "Calendario de procesos": H1 and title tag. "Eventos cerca de mí": home hero row (no city filter exists). "Eventos y networking": home route stop, link "Ver el calendario →". "Ver el calendario→": tools CTA. Eyebrow "Herramienta". |
| **The tools as a group** | "Herramientas": header menu, bottom bar button (opens a sheet titled "Herramientas"), footer group, palette group, eyebrow on `/diagnostico`, `/encaje`, `/cv`, `/practica`. "Herramienta" (singular) eyebrow on `/candidaturas`, `/semana`, `/calendario`. `/ofertas` eyebrow "Ofertas". |
| **Account** | "Registrarse" (→ `/entrar?modo=crear`) and "Iniciar sesión" (→ `/entrar`): header (desktop) and phone menu. "Entrar o crear cuenta": footer, palette. "Entrar" / "Crear cuenta": page H1 and tabs. "Crea una cuenta": `/encaje` nudge. "Mi cuenta": footer, palette, title tag. "Mi Path": `/cuenta` eyebrow. "Cuenta": palette group and `/cuenta/alertas` eyebrow. "Tu cuenta": `/entrar` and `/cuenta/bienvenida` eyebrow. |
| **Alerts** | "Alertas": `/cuenta` card title. "Avisos por email": H1 and title of `/cuenta/alertas`, eyebrow of `/alertas/baja`. "Activar alertas", "Gestionar alertas": buttons. "Activar avisos", "Pausar avisos". "avisos": legal and email copy. Not reachable from the public nav. |
| **Contribute** | "Contribuir como experto": footer. "Contribuir como profesional": title tag. "Para profesionales": eyebrow. "Ayúdanos a que las guías sean correctas": H1. Footer lists it under **"Preparación"**. |
| **Brand** | "Path": wordmark, title suffix, `aria-label="Path, inicio"`, footer. Footer also says "Quién hay detrás". The old repo name survives in one place users never see: the localStorage key `carrera-web.profile.v1`. |
| **Breadcrumb root** | "Inicio" (guides, hubs, `/preparacion`, `/recursos`). The bottom bar calls the same page "Inicio"; the header brand has `aria-label="Path, inicio"`. Tool pages have **no** breadcrumb. |
| **Palette** | Header search: "Buscar" with `Ctrl K`/`⌘K` hint; bottom bar "Buscar"; dialog placeholder "Busca una industria o guía…"; combobox label "Buscar industrias, guías y herramientas"; 404 copy "Pulsa Ctrl+K (⌘K en Mac) para buscar por toda la web". |
| **Announcement** | "Nuevo" tag, "Tracker de candidaturas →" (→ `/candidaturas`). |

## 3. Local vs account data

The tools run in the browser; the account adds server-side storage for four things (profile,
applications, alert subscription, consents). **Quotes are what the UI says today.**

| Data | Browser (key) | Account (Supabase) | Sync between the two | What the UI says (quote) |
| --- | --- | --- | --- | --- |
| Applications | `path.applications.v1` | table `applications` | Manual one-way import: banner on `/candidaturas` when signed in and local rows exist, **"Importarlas a mi cuenta"**; local rows are cleared after import. From `/ofertas`, **"Añadir a candidaturas" always writes the local key**, even when signed in (the row then appears behind that banner) | Signed out: "Sin cuenta, se guarda solo en este navegador." Signed in: "Con tu cuenta, se guardan en ella y las ves desde cualquier dispositivo." Banner: "Tienes N candidaturas guardadas en este navegador." |
| Encaje profile (detected skills, cities, industries) | `carrera-web.profile.v1` (active, legacy key name) and `path.encaje.profiles.v1` (up to 3 named profiles) | none | none. The UI says it is coming | Shown only to signed-in visitors: "Tu perfil se guarda en este navegador. Guardarlo también en tu cuenta llegará pronto." Shown to signed-out visitors: "Crea una cuenta para guardarlo y recibir alertas." (the profile is not saved to the account, so "guardarlo" is not true today). Account card: "Tu perfil guardado en este navegador:". Delete button "Borrar mi perfil de este navegador". |
| CV text | never stored | none | none | "Tu CV no sale del navegador." "Hemos leído tu CV en este navegador. No se ha enviado nada." |
| BYOK API key | `sessionStorage` `path.byok.key.<provider>`, or `localStorage` with "Recordar en este navegador" (`path.byok.remember`) | none | none | "Se queda en tu navegador. Path no la ve ni la guarda." "Tu clave no sale de tu navegador. Las llamadas van directas de tu pestaña al proveedor, sin pasar por Path." |
| CV review (feedback only) | `path.cvreview.v1`, only if the user presses save | none | none | "Guardada el {date} en este navegador. Solo el feedback, no tu CV." "Revisión guardada en este navegador" (toast) |
| Practice history | `path.practice.history.v1` (scores, 60 max) | none | none | "La conversación no se guarda. Vive en la página y puedes descargarla. Solo se quedan tus puntuaciones, en este navegador, para ver tu progreso." |
| Saved guides and resources ("Guardados") | `path.saved.v1` | table `saved_items` exists and is exported, but **no UI writes to it** | none | `/cuenta` delete copy lists "tus elementos guardados" among what is deleted |
| Starter-path ticks | `path.onboarding.v1` | none | `/empezar` counts only local applications; `/cuenta` "Tu camino" also counts remote ones | `/empezar`: "No hay cuenta ni se envía nada." "Se guarda en este navegador." |
| Weekly ticks | `path.week.v1` | none | none | "se calcula en tu navegador"; ticks reset on Monday |
| Quiz answers | never stored | none | none | "No guardamos tus respuestas: todo ocurre en tu navegador y no se envía nada." |
| Announcement dismissed | `path.announcement.v1` | none | none | none (an `aria-label="Cerrar el aviso"` button) |
| Postings density | `path.ofertas.density.v1` | none | none | none |
| Profile (name, degree, year, sectors, terms, marketing opt-in) | none | tables `profiles`, `consents` | n/a | `/entrar`: "La cuenta solo sirve para guardar tu progreso, recibir alertas de ofertas y practicar con tu propia clave de IA." |
| Alert subscription | none | table `alert_subscriptions` | n/a | "Usamos únicamente tus preferencias de aviso, nunca tu CV." |
| Account export / delete | none | all five tables; RPC `delete_my_account` | n/a | "Descarga una copia de todo lo que guardamos sobre ti, o cierra la sesión." Delete lands on `/?cuenta=eliminada` with no message |

Other facts. The home page and footer say nothing about what an account adds; the only places that
say so are `/entrar` (lead), the `/encaje` nudge and `/cuenta`. `/legal/cookies` is the most complete description: local storage holds "tu perfil y sus versiones (Encaje), tus candidaturas, lo marcado en Mi semana, el historial de notas de la práctica (sin el texto de tus respuestas), la última revisión de CV si decides guardarla (nunca el CV) y si cerraste el aviso de la parte superior", and "No sale de tu dispositivo salvo lo que guardes en tu cuenta si inicias sesión".
The header never shows a signed-in state: "Registrarse" and "Iniciar sesión" are rendered for
everybody, and sign-out exists only on `/cuenta` ("Cerrar sesión").

## 4. Facts that stand out (no judgement)

1. **All six `/preparacion/<guia>` pages are stubs** ("En preparación"). They are promoted in the
   header "Recursos" menu (first four), in the home hero row "Procesos de selección", in the home
   route stop "Prepárate", in the palette and in every guide's "Related" block.
2. `/preparacion/cv-y-carta` has no content but is linked from the industry hubs' "Related",
   from `big-law/proceso.mdx` (line 38, `[CV y carta](/preparacion/cv-y-carta)`) and from the CV
   review result (`CV_GUIDE`). It does not appear in the sitemap (`hasContent: false`).
3. `NAV_LINKS` in `site-data.ts` (Industrias, Preparación, Recursos, Ofertas) is defined and
   exported but not rendered by the header, bottom bar or footer. The header builds its own three
   menus (`Industrias`, `Herramientas`, `Recursos`).
4. `ROUTES.signUp` and "Registrarse" and "Iniciar sesión" are always visible, signed in or not.
5. `/dev/ui` and `/dev/art` answer 200 in production.
6. Account routes redirect signed-out visitors to `/entrar?next=…`; `/cuenta/exportar` never reaches
   its own 401 answer through the browser.
7. The `/` H1 `textContent` is "Path te ayuda a construir tu carrera en consultoríaconsultoría": the
   rotating word is present twice in the DOM text (hero cascade; accessible name may be fine).
8. Eyebrows of tool pages differ: "Herramientas" (four pages), "Herramienta" (three), "Ofertas" (one),
   "Empieza aquí" (one).

## Recommendations (opinion, for Phase 1)

Kept short on purpose; the naming and sitemap decisions are Pablo's.

- One name per concept before any restructuring: choose between "Encaje / Tu encaje / Mi encaje",
  "Preparación / Procesos de selección / Guías de preparación", "Recursos / Biblioteca de recursos",
  "Empezar / Empieza aquí". The census above lists every variant to pick from.
- Decide the destination of "Empezar" (today `/encaje`, while `/empezar` exists and is only in the footer).
- Treat the six prep guides as unpublished: either hide them from primary navigation until written or
  point the primary entries at the industry `proceso` chapters that do have content.
- Align the tool eyebrows (one word) and give tool pages a breadcrumb or a "next step" like the guides have.
- Make the sign-up promise explicit (what an account saves today: applications, profile, alerts) and
  remove "llegará pronto" claims or ship the sync; make `/ofertas` "Añadir a candidaturas" respect the
  signed-in tracker.
- Guard `/dev/ui` and `/dev/art` like the other dev routes.
