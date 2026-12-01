# UX audit A2: heuristic and task audit (nav/UX Phase 0)

Session A2, 2026-12-01. Read-only: no app code was changed. Scope and method are in
`docs/briefs/nav_phase0.md` (A2) and the hypotheses in `docs/design/nav-ux-plan.md` section 2.
UI copy is quoted in Spanish exactly as rendered. Facts and opinions are separate: sections 1 to 8
are facts and ratings, section 9 is **Recommendations**, section 10 lists what was not verified.

Severity scale (Nielsen): 0 not a problem, 1 cosmetic, 2 minor, 3 major, 4 catastrophic.

## 0. Top of page: the five things to know

1. **Severity 4, found by accident while running T2:** after any in-app navigation to `/encaje` or
   `/cv`, the WebAssembly engine is blocked by the page's Content Security Policy. The offers
   ranking shows «No hemos podido cargar el motor de ordenación. Recarga la página.» and `/cv` shows a
   raw browser error. It works only on a direct load or reload. Reproduced on the local build and on
   https://pathcareers.app (F1).
2. **There is no way to find the alerts feature** from the signed-out site. Palette search for
   «alertas» returns «Nada para «alertas».» and no public page links to it (F2, task T5).
3. **«Procesos de selección» and «Prepárate» lead to a hub where 6 of 6 guides are «En preparación».**
   The real preparation content lives inside the industry guides (F3, task T3).
4. **Half the industries are placeholders** (Inteligencia artificial, Data science, Private equity) and
   are presented like the others (F4, task T1b).
5. **Naming and "front door" problems are worse than the plan says:** 13 concepts, most with 2 to 4
   names, each, and «Empezar» in the header opens the CV tool while «Empieza aquí» is a different page
   that only the footer links to (F5, F8).

Task outcome: T1 success, T2 partial, T3 partial, T4 success, T5 partial (unverified past sign-in),
table in section 2.

## 1. Method and environment

- Build from this worktree (`npm ci`, `npm run build`, `next start -p 5120`, branch base `cf4045c`).
  Playwright (Chromium) drove each task from `/`, 1280x800 and 375x812 (touch, mobile UA), a fresh
  browser context per run (empty localStorage). Screenshots and logs are produced by throwaway
  scripts kept outside the repo.
- **No database is attached to the 5120 build**, so `/ofertas` shows «Aún no hay ofertas». For the
  tasks that need postings (T2 result, T5 `/ofertas`) a second server on 5121 reads the repo's
  fictional fixture rows (`e2e/mock-postgrest.mjs` on 5129, the same mock the e2e suite uses). Those
  offers («Consultora Ficticia», «Datos Inventados») are test data. Production showed 28 offers
  when read anonymously on 2026-12-01.
- CV used: a short fictional text file (no real person). Nothing was typed into an e-mail field,
  no account was created, no outside service received personal data. Two anonymous page loads of
  https://pathcareers.app were made to check F1 on production.
- Task clicks: a click or a file choice counts as one. Typing is not counted. Scroll screens are the
  viewport heights scrolled to reach a click target. A task "succeeds" if a reasonable student
  reaches the thing they wanted without giving up or landing somewhere wrong.
- Automated checks: axe-core (wcag2a, wcag2aa, wcag21a/aa, wcag22aa and best-practice) on 21 pages
  at both widths; keyboard tab order on `/`; touch-target sizes at 375 px; horizontal overflow.
- Screenshots: `docs/screenshots/ux-audit/`. `T<n>-<step>-<width>.png` follow the tasks (step logs
  in Appendix A); `H-<surface>-<width>.png` are the heuristic pass (shell and page types).

## 2. Task table

| Task                                                        | Steps (1280 / 375)                                                                                                              | Clicks to goal                     | Scroll screens to goal                           | Success                                                                                                  | Top friction                                                                                                                                     |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **T1** Pick an industry and read its guide                  | `/` → hero «Industrias» → card «Consultoría» → «Empieza por «Cómo funciona»» (3 pages)                                          | 3 / 3                              | 1 / 1                                            | **Yes** for Consultoría, Banca de inversión, Big Law                                                     | The guide ends in links to other guides only, no next stage (F6). The page is 4.1 / 5.8 screens long.                                            |
| **T1b** Same, industry «En preparación» (IA)                | `/` → «Industrias» → card «Inteligencia artificial»                                                                             | 2 / 2                              | 2 / 3                                            | **No** for Inteligencia artificial, Data science, Private equity                                         | «de momento aquí no hay más. La guía de consultoría te enseña cómo será.» The student's industry is a placeholder (F4).                          |
| **T2** Check my CV against the offers                       | `/` → hero «Mi encaje» → upload CV → (error) → reload → upload again → scroll to step 4                                         | 4 / 4 (2 if no error)              | 6 / 10 (2 / 5 of them wasted in the error state) | **Partial**: fails on the first pass, works after reload                                                 | Engine blocked by CSP after in-app navigation (F1). The answer is step 4 of a single page that is 6.2 / 8.6 screens long with a CV loaded (F10). |
| **T2b** Same, student who reads «CV» and opens «Revisar CV» | `/` → «Herramientas» (or «Menú») → «Revisar CV» → upload                                                                        | 3 / 3                              | 0 / 0                                            | **No**: lands on the AI feedback tool (needs an API key), not the offers match; upload shows a raw error | Tool names and menu text do not tell «Encaje» and «Revisar CV» apart (F11). Raw CSP error on upload (F1).                                        |
| **T3** Prepare a case interview for next week               | `/` → hero «Procesos de selección» → «Entrevistas de caso» (placeholder) → «Caso práctico» → «Herramientas» → «Práctica con IA» | 5 / 5 (content reached at click 3) | 1 / 2                                            | **Partial**: the guide asked for is empty, real content is one detour away; practice needs an API key    | 6 of 6 prep guides are «En preparación» (F3). No timeline for "next week"; `/semana` is empty (F6).                                              |
| **T4** Track an application I just sent                     | `/` → announcement «Nuevo: Tracker de candidaturas» → «Añadir la primera» → fill form → «Guardar» → reload                      | 3 / 3                              | 0–1 / 0–1                                        | **Yes**, and the card survived a reload                                                                  | The best flow of the five. After saving there is no suggestion for the next step; the form is 10 fields on one screen (F6, F16).                 |
| **T5** Set an alert for new postings (stop at sign-in)      | `/` → search «alertas» (nothing) → «Herramientas» → «Ofertas» (no alert option) → «Registrarse» → `/entrar?modo=crear`          | 4 / 5 (to sign-up)                 | 0 / 0 (+2 / +4 reading `/ofertas`)               | **Partial**: reaches sign-up only by guessing; alerts are never mentioned before `/entrar`               | No public link to `/cuenta/alertas`; palette finds nothing; the feature is called «alertas» and «Avisos por email» (F2).                         |

"Clicks to goal" at 375 uses the hero list, the announcement or the **Menú** button (header
popover); the bottom bar was used only for «Buscar» in T5 because no task started from a slot it
has except Candidaturas (T4 used the announcement as a student would on first sight).

### Friction notes per task (what was unclear, missing or repeated)

**T1.** `/` is 7 screens (1280) and 11.2 (375). The hero shows one industry word at a time
(consultoría, banca de inversión, derecho de negocios), but the entry list on the right/below is
generic: «Industrias», «Mi encaje», «Procesos de selección», «Eventos cerca de mí». At 375 the H1
and lead fill the first screen and only the first entry («Industrias», y≈600 of 812) is visible
above the bottom bar (`T1-01-375`). `/industrias` has the cards 1 screen down at 1280 (filter row
first), and an inline «Comparar» tool below them. The industry hub (`T1-03`) is the best page in
the audit: «La guía, en orden» 01 to 07, a primary button, 22 sources, review dates. The guide
section page has a left table of contents, «← Anterior / Siguiente →» and «Relacionado», but
«Relacionado» links only to prep guides and other industries (`T1-05`).

**T2.** The hero entry says «Tu CV frente a ofertas reales, leído en tu navegador.» which is exactly
the task, so the first click is easy. The page is called «Tu encaje» (H1), the entry «Mi encaje», the
menu «Encaje» and its description «Ordena las seis industrias según tu perfil.» (offers are not
mentioned). After the CV is read, steps 2 to 4 are stacked on one page: profile form, «Qué suele
pedirse», «Ofertas, ordenadas para ti». The result the student came for is last. See F1 for the
failure and `T2-03`, `T2-04` for the screens.

**T3.** The hero entry is titled «Procesos de selección» but the page is titled «Preparación»
(eyebrow «Guías transversales»); the menu calls the group «Recursos» → «Todas las guías de
preparación»; the footer says «Guías de preparación». The student reaches six cards, all tagged «En
preparación». «Entrevistas de caso» says «Estamos escribiendo esta guía a partir de fuentes
citables. Hasta entonces, aquí tienes dónde se usa y qué material enlazamos.» and links «Caso
práctico: estimación de mercado» (`T3-03`, `T3-04`). That case is a real interactive exercise («Sin
IA y sin cuenta», 7 steps). `/practica` then asks for an AI API key before anything else (`T3-06`),
with a Gemini free-tier hint. Nothing helps with the "next week" constraint.

**T4.** The announcement bar is the only first-glance route to the tracker on desktop; if the bar is
dismissed it is «Herramientas» → «Candidaturas» (2 clicks). The page states «Sin cuenta, se guarda
solo en este navegador.» up front. The board counts update at once («Total 1», «En proceso 1», «Tasa de
respuesta 0%»). At 375 the bottom bar hides while typing and returns afterwards (by design).

**T5.** See F2. The first mention of alerts anywhere is the blurb on `/entrar`: «La cuenta solo sirve
para guardar tu progreso, recibir alertas de ofertas y practicar con tu propia clave de IA.» and the
last line of `/encaje`: «Crea una cuenta para guardarlo y recibir alertas.» Per the code, after
signing in `/cuenta` shows «Activar alertas» and `/cuenta/alertas` (title «Avisos por email») shows
«Los envíos aún están en pruebas.» while `ALERTS_LIVE` is off (PROGRESS lists it as pending); not
verified live, no account was created.

## 3. Findings, severity-ranked

Each finding: ID, severity, heuristic, evidence, where. "H#" are Nielsen's ten (H1 visibility of
status, H2 match with the real world, H3 user control, H4 consistency and standards, H5 error
prevention, H6 recognition over recall, H7 flexibility and efficiency, H8 minimalist design, H9 help
users recover from errors, H10 help and documentation) plus **WDN** = "what do I do next?".

| ID      | Sev   | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Heuristic                                                                                                              | Evidence                                                                                                                                                                                                                                                                                               |
| ------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **F1**  | **4** | **WASM engine blocked after in-app navigation.** The CSP allows `'wasm-unsafe-eval'` only for documents loaded at `/encaje` and `/cv` (`next.config.mjs:35,81-106`). A soft navigation from any other page (tested: the hero «Mi encaje» to `/encaje` and the «Herramientas» menu to `/cv`; the palette and the bottom sheet use the same router and were not tested one by one) keeps the CSP of the page it started from, so CV parsing and ranking fail. `/encaje` shows «No hemos podido cargar el motor de ordenación. Recarga la página.» (also with no CV: the first ranking call fails). Uploading a CV shows the raw browser error «WebAssembly.instantiateStreaming(): Compiling or instantiating WebAssembly module violates the following Content Security policy directive because 'unsafe-eval' is not an allowed source of script…». `/cv` shows the same raw text and gives no reload hint. A direct load or reload works. | H9, H1, H5                                                                                                             | `T2-03-*`, `T2-04-*`, `T2b-04-*`; reproduced on `pathcareers.app`: `/` → click «Mi encaje» → notice; direct `/encaje` → no notice. The e2e suite loads these routes directly, so it cannot catch it. The notice text is also a catch-all: any rejection from `loadEngine` shows «motor de ordenación». |
| **F2**  | **3** | **Alerts are undiscoverable.** No public page links to `/cuenta/alertas`. Palette query «alertas»: «Nada para «alertas». Prueba con el nombre de una industria o de una guía.» `/ofertas` has filters but no alert option. Header, footer, bottom bar: no mention. The first mention is the `/entrar` blurb. The page itself is «Avisos por email» while the route, the button («Activar alertas») and the copy say «alertas». Public copy promises alerts that are still «en pruebas».                                                                                                                                                                                                                                                                                                                                                                                                                                                    | H6, H2, H4, WDN                                                                                                        | `T5-03-*`, `T5-05-*`, `T5-06-*`, `T5-07/08-*`; link scan of 17 public routes found no href to alerts; code: `cuenta/alertas/page.tsx:46,68`.                                                                                                                                                           |
| **F3**  | **3** | **The preparation hub is a wall of placeholders.** `/preparacion`: «Mostrando 6 de 6 guías», every card tagged «En preparación» (including «CV y carta de presentación», the dangling route of the plan). The hero entry «Procesos de selección» and the home step «Prepárate / Abrir las guías →» both lead here. The useful content (7-section guides, «Proceso de selección», «Caso práctico») is under `/industrias/<slug>/…`, reachable from the placeholder pages only through «Dónde la tratan las guías de industria».                                                                                                                                                                                                                                                                                                                                                                                                             | H2, H6, WDN                                                                                                            | `T3-02-*`, `T3-03-*`, `H-preparacion-*`, `H-cv-y-carta-*`.                                                                                                                                                                                                                                             |
| **F4**  | **3** | **3 of 6 industries are placeholders presented as equals.** `/industrias` mixes «8 páginas con fuentes» cards with «En preparación» cards (`T1b`); header menus mark them «Pronto»; the diagnostic, the palette and the footer list them without marking. A student whose industry is Inteligencia artificial, Data science or Private equity (half of the product promise) gets «de momento aquí no hay más» after 2 clicks. The hero rotation avoids them (good).                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | H1, H2                                                                                                                 | `T1b-03-*`; `H-menu-phone-375` («Pronto» badges); home «En preparación» badges.                                                                                                                                                                                                                        |
| **F5**  | **3** | **Front doors: three overlapping, one mislabeled.** Header «Empezar» (primary button, 90x40) → `/encaje` (CV upload). «Empieza aquí» → `/empezar` ("Cuatro pasos para arrancar": 1 diagnostic, 2 guide, 3 Encaje, 4 first application) is linked only from the footer and from the empty state of `/semana` («Empezar»); palette query «empezar» returns nothing. `/diagnostico` ("Ocho preguntas, un minuto") duplicates step 1 of `/empezar`. Home has a fourth: «Desde el primer paso hasta la oferta» with six stops. «Empezar» is also the third-last link of the phone menu.                                                                                                                                                                                                                                                                                                                                                         | H4, H2, WDN                                                                                                            | `H-empezar-*`, `H-semana-*`, palette probe, `src/components/ui/site-data.ts` (`FOOTER_GROUPS`).                                                                                                                                                                                                        |
| **F6**  | **3** | **Tools and guides do not point to the next stage.** `/diagnostico` result links only to guides («Leer la guía de Banca de inversión»), not to Encaje or Candidaturas. Guide section pages end with «Relacionado» (guides) and the pager. `/encaje` ends with «Crea una cuenta para guardarlo y recibir alertas.» `/candidaturas` after saving shows only the board. `/practica` and `/cv` offer one in-page link or none. `/ofertas` does not offer to rank by profile. The only stage structure is the home's six stops, which the nav does not repeat.                                                                                                                                                                                                                                                                                                                                                                                  | WDN, H7                                                                                                                | `H-diagnostico-result-*`; T1 bottom text; `T4-05-*`; `T3-06-*`; T2 step 4.                                                                                                                                                                                                                             |
| **F7**  | **3** | **The vocabulary drifts across 13 concepts** (table in section 5). Examples: «Encaje» (menu) / «Mi encaje» (hero) / «Tu encaje» (page H1, title) / «Probar Encaje» (home) / «Encaje» button inside the Menú; «Revisar CV» / «Revisa tu CV con IA»; «Práctica con IA» / «Práctica de entrevistas» / «Practica la entrevista…»; «Calendario» / «Calendario de procesos» / «Eventos cerca de mí»; «Alertas» / «Avisos por email». Eyebrows are «Herramientas» on four tools and «Herramienta» on three.                                                                                                                                                                                                                                                                                                                                                                                                                                       | H4                                                                                                                     | Section 5; `probe` output of titles, eyebrows and H1s on 20 routes.                                                                                                                                                                                                                                    |
| **F8**  | **3** | **«Eventos cerca de mí» promises what `/calendario` does not have.** The calendar has one filter («Industria»), no location, no events and no dates: «Aún no hay fechas publicadas. Ninguna de las webs oficiales que hemos revisado publica todavía fechas…». Each row is a firm with «sin fechas» and a link to its careers page. (Dates are null on purpose per PROGRESS.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | H2                                                                                                                     | `H-calendario-*`, hero copy `T1-01-*`.                                                                                                                                                                                                                                                                 |
| **F9**  | **2** | **Header menus: hover opens, a click closes.** On a mouse, `pointerenter` opens the panel and the trigger's `onClick` toggles it, so a human click on the already-open «Herramientas» closes it (measured: hover 400 ms → `aria-expanded="true"`; click → `"false"`). A student who clicks the label expecting a page makes the menu vanish. Touch and keyboard are unaffected. Playwright's instant click hid this in T2b.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | H3, H4                                                                                                                 | `H-menu-hover-then-click-1280.png`; `Header.tsx:221` (hover opens) and `:246` (trigger `onClick` toggles).                                                                                                                                                                                             |
| **F10** | **2** | **The result of Encaje is the fourth block of a long single page.** 3.9 screens at 1280 and 6.0 at 375 before a CV, 6.2 / 8.6 after. Order: 1 upload, 2 profile form (3 profile slots, 8+ fields), 3 «Qué suele pedirse», 4 offers. No summary at the top, no jump links, no sticky "see offers".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | H8, H1                                                                                                                 | `T2-06..08-*`.                                                                                                                                                                                                                                                                                         |
| **F11** | **2** | **«Encaje» vs «Revisar CV» vs «Diagnóstico»: three CV/profile tools, descriptions do not separate them.** Menu: «Encaje: Ordena las seis industrias según tu perfil. Tu CV no sale del navegador.», «Revisar CV: Comentarios sección a sección con tu propia clave.», «Diagnóstico: ¿Qué industria encaja contigo?». The hero says Encaje is «Tu CV frente a ofertas reales». A student who types «CV» into the palette gets «CV y carta de presentación» (a placeholder guide) first, then «Revisar CV».                                                                                                                                                                                                                                                                                                                                                                                                                                  | H2, H6                                                                                                                 | `T2b-*`; palette probe query «cv».                                                                                                                                                                                                                                                                     |
| **F12** | **2** | **Bring-your-own-key gate before any value** on `/practica` (and `/cv` feedback): provider choice, key, «Recordar en este navegador», model, then the topic. The copy is honest and lists who pays. There is no way to see what a session looks like first.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | H10, H1                                                                                                                | `T3-06-*`, `H-practica-*`. Product constraint (AGENTS.md rule 3), listed for the journeys, not as a defect.                                                                                                                                                                                            |
| **F13** | **2** | **Phone: four navigation surfaces for the same eight tools.** Header «Menú» popover (24 links; tools are names only, «Encaje» is link 8 and «Ofertas» link 14), bottom-bar «Herramientas» sheet (names plus one-line descriptions), palette (names plus truncated descriptions, tools listed first), footer. Same list, three densities. Palette placeholder «Busca una industria o guía…» does not mention tools. See section 6.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | H4, H8                                                                                                                 | `H-menu-phone-375`, `H-bottom-sheet-tools-375`, `H-palette-375`.                                                                                                                                                                                                                                       |
| **F14** | **2** | **Palette has gaps.** Not found: «Empieza aquí», alerts, «Contribuir como experto», legal. Present: «Mi cuenta: Tus datos y tu encaje» although `/cuenta/encaje` is now a redirect (`next.config.mjs:73`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | H6, H4                                                                                                                 | Palette probe (queries «alertas», «empezar», «cuenta», «cv», «caso», «ofertas»).                                                                                                                                                                                                                       |
| **F15** | **2** | **Local vs account is explained in scattered sentences, not once.** Per tool: «Sin cuenta, se guarda solo en este navegador.» (candidaturas), «Tu CV no sale de tu navegador.» (encaje), «La conversación no se guarda.» (práctica), «No guardamos tus respuestas» (diagnóstico). The benefits of an account appear on `/entrar` and at the foot of `/encaje`. No page says which of the tools' data an account would sync. (Signed-in behaviour not verified.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | H1, H10                                                                                                                | Quotes above; `H-entrar-*`.                                                                                                                                                                                                                                                                            |
| **F16** | **2** | **Touch targets below the 44 px rule** at 375: «Fuente: …» links in industry cards 126x20, «Ver la guía» 250x24, prep card titles 22 high, recursos item links 22 high, section TOC chips 343x33, Encaje checkboxes 24x24. Inline citation markers (15x11) are inline links in running text. `/industrias` 12 elements, `/preparacion` 6, `/recursos` 27 (first screens). AGENTS.md rule 9 and the UI README ask for 44 px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | WCAG 2.5.5 (AAA) / 2.5.8 (AA, 24 px)                                                                                   | `probe` run at 375 on 9 routes. Most are links in lists; 2.5.8 (24 px) is met except the 20-22 px high items.                                                                                                                                                                                          |
| **F17** | **2** | **Account entry is three adjacent buttons plus a duplicate tab.** Header: «Registrarse», «Iniciar sesión», «Empezar» (ink). `/entrar` repeats the choice as «Entrar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Crear cuenta». Signed-out «Mi cuenta» exists only in the footer and palette and redirects to `/entrar?next=%2Fcuenta`. | H4, H8                                                                                                                                                                                                                                                                                                 | `H-entrar-*`, `H-cuenta-signed-out-*`. |
| **F18** | **2** | **Mobile home: the entry list starts below the fold.** 375x812: H1, lead, then «Industrias» at y≈600, the remaining three entries under the bottom bar; the page is 11.2 screens. (PROGRESS already tracks the cascade's reserved two lines.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | H1, WDN                                                                                                                | `T1-01-375`.                                                                                                                                                                                                                                                                                           |
| **F19** | **1** | **Stale navigation data.** `NAV_LINKS` in `site-data.ts` (Industrias, Preparación, Recursos, Ofertas) is exported and unit-tested but the header renders Industrias, Herramientas, Recursos. «Preparación» and «Ofertas» have no top-level entry.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | H4                                                                                                                     | `site-data.ts:42`, `ui.test.tsx:87`, `Header.tsx` `MENUS`.                                                                                                                                                                                                                                             |
| **F20** | **1** | **Heading order** invalid on `/calendario` and `/empezar` (axe `heading-order`, moderate); content such as the announcement bar's tag sits outside a landmark (axe `region`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | WCAG 1.3.1                                                                                                             | axe run on 22 page/width pairs per width; no other violations.                                                                                                                                                                                                                                         |
| **F21** | **1** | **Announcement bar advertises a feature** («Nuevo» + «Tracker de candidaturas») instead of a path; it is the quickest way to Candidaturas on first view and disappears when dismissed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | H8                                                                                                                     | `T4-02-*`.                                                                                                                                                                                                                                                                                             |

Not findings (checked and fine): no horizontal overflow on any of 22 pages at 375 px (checked) and at 1280; skip link is the
first tab stop and focus outlines are 3 px on every tab stop of `/`; 404 page offers search and four
links; guide hubs have strong information scent; `/candidaturas` keeps data on reload; the bottom bar
steps aside while typing; the hero H1 has a static screen-reader word.

## 4. Heuristic pass by surface

| Surface                                                                                                         | Works                                                                                                         | Does not (finding)                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Header, desktop** (`H-menu-*-1280`)                                                                           | Three menus with descriptions; current section marked with a dot; palette button shows «Ctrl K».              | Hover-then-click (F9); no entry for Preparación, Ofertas, Empezar (F19, F5); three account buttons (F17). «Recursos» menu is mostly preparation guides. |
| **Phone menu** (`H-menu-phone-375`)                                                                             | Full screen, one-hand scroll, «Pronto» badges.                                                                | 24 links, names only (F13); «Empezar» is the 22nd.                                                                                                      |
| **Bottom bar** (`T1-01-375`)                                                                                    | Labelled icons, hides when typing, current item marked.                                                       | Slots miss Ofertas, Encaje and account (section 6).                                                                                                     |
| **Palette** (`H-palette-*`)                                                                                     | Tools first, empty state is polite and instructive.                                                           | Gaps and placeholder (F14, F13).                                                                                                                        |
| **Breadcrumbs**                                                                                                 | Present on industries, preparation, recursos; compact «Inicio / Industrias / Consultoría».                    | Absent on tools; sit above the PageHeader; the current page repeats as H1 (WDN: no "back to results" on tools).                                         |
| **Footer** (`H-footer-*`)                                                                                       | Complete sitemap in four groups; 44 px targets.                                                               | «Empieza aquí» inside «Herramientas»; «Contribuir como experto» inside «Preparación»; «Mi cuenta» next to «Entrar o crear cuenta» (F5, F17).            |
| **Landing `/`**                                                                                                 | Hero entries are a real task list; six-stop route; photo cards.                                               | F18, F5, F8; 7 / 11.2 screens.                                                                                                                          |
| **Guide `/industrias/consultoria/…`**                                                                           | Hub with numbered sections, TOC, pager, sources and review date.                                              | F6.                                                                                                                                                     |
| **Tools:** `/encaje`, `/cv`, `/diagnostico`, `/practica`, `/candidaturas`, `/semana`, `/ofertas`, `/calendario` | Clear H1s, privacy copy near each action, honest empty states.                                                | F1, F10, F11, F12, F2, F7. `/semana` and `/ofertas` (no database) are empty for a first visit: «Tu semana está en blanco», «Aún no hay ofertas».        |
| **Listing `/ofertas`** (fixture)                                                                                | Four filter groups as links, density toggle, «Añadir a candidaturas» on each row, source and date.            | No alert, no profile ranking link (F2, F6).                                                                                                             |
| **Account, signed out**                                                                                         | `/cuenta` and `/cuenta/alertas` redirect to `/entrar?next=…`; reasons to sign up and the age rule are stated. | F2, F15, F17.                                                                                                                                           |
| **404** (`H-404-*`)                                                                                             | Says what happened, mentions Ctrl+K, offers «Ir al inicio», «Industrias», «Diagnóstico», «Candidaturas».      | None.                                                                                                                                                   |

### Accessibility summary (accessibility-review pass, WCAG 2.1/2.2 AA)

| Check                         | Result                                                                                                                                                                                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe-core, 21 pages x 2 widths | 0 serious or critical. Moderate only: `region` (content outside a landmark; first node is the «Nuevo» tag of the announcement bar) on every page at 1280 and on `/` and `/industrias` at 375; `heading-order` on `/calendario` and `/empezar`. |
| Keyboard                      | Tab order on `/`: skip link, announcement, close, logo, three menu buttons, search, three account buttons; focus outline 3 px solid on each. Menus support ArrowDown/Up and Escape (code).                                                     |
| Reflow                        | No horizontal overflow at 375 on any page.                                                                                                                                                                                                     |
| Targets                       | F16.                                                                                                                                                                                                                                           |
| Raw errors                    | F1 exposes a technical error string to readers and screen readers.                                                                                                                                                                             |
| Not run                       | Screen reader pass, 200 % zoom, contrast measurement (axe reported no contrast violations).                                                                                                                                                    |

## 5. Naming census (as rendered)

| Concept            | Names found (where)                                                                                                                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CV-to-offers tool  | «Encaje» (Herramientas menu, palette, footer, bottom sheet), «Mi encaje» (hero entry), «Tu encaje» (H1, title), «Probar Encaje» / «Probar Encaje →» (home), «Empezar» (header button to the same page), «Tu encaje» in «Mi cuenta: Tus datos y tu encaje» (palette) |
| CV feedback tool   | «Revisar CV» (menu, footer, palette), «Revisa tu CV con IA» (title), «Revisa tu CV, sección a sección.» (H1)                                                                                                                                                        |
| Interview practice | «Práctica con IA» (menu, footer), «Práctica de entrevistas» (title), «Practica la entrevista antes de la entrevista.» (H1), «Practicar una entrevista →» (home)                                                                                                     |
| Preparation        | «Preparación» (title, H1, breadcrumb), «Procesos de selección» (hero), «Prepárate» / «Abrir las guías →» (home), «Guías de preparación» (footer), «Todas las guías de preparación» (menu, palette), «Guías transversales» (eyebrow)                                 |
| Resources          | «Recursos» (menu, title, H1), «Biblioteca de recursos» (menu link, footer, palette), «Material revisado» (eyebrow)                                                                                                                                                  |
| Calendar           | «Calendario» (menu, footer), «Calendario de procesos» (title, H1), «Eventos cerca de mí» (hero), «Eventos y networking» / «Ver el calendario →» (home step 3)                                                                                                       |
| Tracker            | «Candidaturas» (menu, bottom bar, footer), «Mis candidaturas» (title, H1), «Tracker de candidaturas» (announcement), «Aplica y sigue tus candidaturas» / «Abrir Candidaturas →» (home), «Añadir a candidaturas» (rows)                                              |
| Week               | «Mi semana» everywhere (consistent); eyebrow «Herramienta»                                                                                                                                                                                                          |
| Start              | «Empezar» (header → `/encaje`; `/semana` empty state → `/empezar`), «Empieza aquí» (footer, `/empezar` title and eyebrow), «Cuatro pasos para arrancar» (H1)                                                                                                        |
| Alerts             | «alertas» (`/entrar`, `/encaje`, URL, «Activar alertas», «Gestionar alertas»), «Avisos por email» (page H1)                                                                                                                                                         |
| Account            | «Registrarse», «Iniciar sesión» (header), «Entrar», «Crear cuenta» (H1 and tabs), «Entrar o crear cuenta» (footer), «Mi cuenta» (footer, palette), «Tu cuenta» (eyebrow)                                                                                            |
| Industries         | «Big Law» (menu, cards) vs «derecho de negocios» (hero rotator) vs «Los grandes despachos de abogados de negocios» (lead); «Banca de inversión» vs «Inversion banking» only in URLs                                                                                 |
| Experts            | «Contribuir como experto» (footer), «Contribuir como profesional» (title), «Para profesionales» (eyebrow)                                                                                                                                                           |
| Tool eyebrow       | «Herramientas» (encaje, cv, diagnóstico, práctica), «Herramienta» (candidaturas, semana, calendario)                                                                                                                                                                |

This table is the evidence; the full census (every variant and its location) is A1's task.

## 6. Mobile navigation (375 px)

Surfaces on a phone: **bottom bar** (Inicio, Industrias, Herramientas, Candidaturas, Buscar),
**header** (search icon, «Menú» button), **palette** (opened by either search control), plus the
bottom bar's **tools sheet** and the **footer**. Measured with Playwright, `H-menu-phone-375`,
`H-bottom-sheet-tools-375`, `H-palette-375`.

|            | Bottom bar                                                                                               | Header «Menú»                                                              | Palette                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| What it is | 5 slots, icon plus label, 56 px high, hides on scroll down and while typing                              | Full-screen popover, 24 links                                              | Modal dialog, tools first, then industries, preparation, account, actions |
| Reaches    | Home, hub, tools sheet, tracker, search                                                                  | Six industries, eight tools, four guides, «Biblioteca», «Empezar», account | Everything except «Empieza aquí», alerts, contribute, legal               |
| Misses     | Ofertas, Encaje, Diagnóstico, account, Preparación                                                       | Descriptions; no «Mi cuenta» when signed out                               | Placeholder omits tools                                                   |
| Duplicates | Search (also in header), Industrias (also first group in Menú), Herramientas (also second group in Menú) | Tools (also bar sheet, palette, footer)                                    | Search entry (two buttons open it)                                        |

- **Overlap.** The same eight tools can be reached from the sheet, the Menú, the palette, the footer and
  (six of them) the home tools tabs. Candidaturas has six entry points (announcement, bar, sheet, Menú,
  palette, footer) plus the home route.
- **Which one a first-time user reaches for** (inference from layout, not from observed users): the
  bottom bar, because it is labelled, always visible at first and in the thumb zone; its «Herramientas»
  opens the sheet with descriptions. The header search icon is icon-only. In the five tasks the hero
  list or the announcement was used first, and «Menú» only when the content did not offer the next
  step.
- **What each misses.** The bar has no slot for the main reason to visit (offers, the CV) or the
  account; the Menú buries tools under six industries and shows no descriptions, so «Encaje» is
  opaque; the palette is the only surface that searches, but its vocabulary (F14) and placeholder
  hide most of what it can find.
- **Good.** The bar yields to the keyboard; the sheet and palette close with Escape (focus trapping not tested);
  nothing overflows horizontally.

## 7. Verdicts on the plan's hypotheses (section 2 of `nav-ux-plan.md`)

| #   | Hypothesis                                                                                                          | Verdict                           | Evidence and refinement                                                                                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Naming drifts                                                                                                       | **Confirmed, wider.**             | Section 5: 13 concepts. Add «Avisos por email» vs «alertas», «Big Law» vs «derecho de negocios», «Contribuir como experto» vs «profesional», «Herramienta» vs «Herramientas».                                                                                                                                      |
| 2   | Two front doors; «Empezar» points to neither                                                                        | **Confirmed, refined.**           | Four doors: header «Empezar» (to Encaje), `/empezar` (footer and `/semana` only), `/diagnostico`, the home's six stops. `/empezar` step 1 is the diagnostic. `/empezar` skips preparation and practice. Palette finds none of «empezar». F5.                                                                       |
| 3   | Flat tool list, not grouped by stage                                                                                | **Confirmed.**                    | The eight tools appear in the same order in the menu, sheet, palette and footer: Encaje, Revisar CV, Diagnóstico, Candidaturas, Mi semana, Práctica con IA, Ofertas, Calendario. Diagnóstico (explore) is third, after two prepare tools; Calendario (explore) is last.                                            |
| 4   | Same thing in several places: «Ofertas» is a nav link and a tool; «Candidaturas» in menu, bar, announcement         | **Half refuted, half confirmed.** | **Refuted for Ofertas:** the rendered header has no «Ofertas» link (`NAV_LINKS` is stale data, F19); Ofertas is only inside the Herramientas menu, so it has less prominence than the plan assumed. **Confirmed for Candidaturas** (6 entry points) and the tools list (4 surfaces on a phone, F13).               |
| 5   | Dead or dangling routes                                                                                             | **Confirmed and refined.**        | `/cuenta/encaje` is a redirect (`next.config.mjs:73`), but palette text still says «Tus datos y tu encaje». «Eventos cerca de mí» → `/calendario` has no city filter, no events, no dates (F8). `/preparacion/cv-y-carta` is not empty: it renders the same «En preparación» template as all six prep guides (F3). |
| 6   | Local vs account is unclear                                                                                         | **Partly confirmed.**             | Every tool states where its own data lives (quotes in F15). Missing: one place saying what an account adds and whether it syncs; the reasons appear only on `/entrar` and at the foot of `/encaje`. Signed-in sync not verified.                                                                                   |
| 7   | Wayfinding inside sections: breadcrumbs above the PageHeader; guides have their own index; tools lack a «what next» | **Confirmed.**                    | Guides: breadcrumb, left TOC, pager, «Relacionado» (good local wayfinding). Tools: no breadcrumb, no next-stage link (F6).                                                                                                                                                                                         |
| 8   | Mobile: three navigation systems                                                                                    | **Confirmed, wider.**             | Four plus the footer (section 6, F13).                                                                                                                                                                                                                                                                             |

### What the plan missed

- **F1** WASM/CSP failure after soft navigation (severity 4): the main path of T2 is broken.
- **F2** Alerts unreachable (only mention is the sign-in blurb; feature still «en pruebas»).
- **F3, F4** Content readiness: 6 of 6 prep guides and 3 of 6 industries are placeholders, yet the nav and home treat them as finished sections.
- **F9** Hover-opens-click-closes menu bug.
- **F8** The hero label «Eventos cerca de mí» promises geography the calendar lacks.
- **F14** Palette gaps and a stale description.
- **F19** `NAV_LINKS` is stale data; «Preparación» and «Ofertas» have no top-level entry.
- Positive finding worth keeping: the industry guide hub and T4 (tracker) are strong models for the other flows.

## 8. Limits of this audit

- One simulated first-time student, not real users; severity and success are expert judgements.
- Signed-in pages were not seen (no accounts by rule): `/cuenta`, `/cuenta/alertas`,
  `/cuenta/bienvenida`, `/cuenta/exportar`. Statements about them come from reading code.
- Offers on the 5121 server are fictional fixtures; the 5120 server has no database. Production has
  real rows that were not exercised beyond F1.
- The hero cascade is animated; screenshots may catch it mid-word (`H-menu-herramientas-1280`).
- Cause of F1 is established from the CSP in `next.config.mjs` and the browser's own message; the
  fix was not tried (read-only session).
- A one-off screenshot (`T1b-03-375`) showed the breadcrumb strip overlapping the header for a
  moment right after navigation; re-checking after 1.5 s showed no overlap, so it is not listed.

## 9. Recommendations

Opinions, for Phase 1 and 2; the orchestrator and Pablo decide.

1. **Fix F1 first, outside the redesign** (small PR): allow `'wasm-unsafe-eval'` on every route that
   links to `/encaje` or `/cv` (or on all routes: it does not allow `eval()` of strings) or make
   those links hard navigations; replace the catch-all notice with the real cause; add an e2e that
   clicks from `/` to `/encaje` and uploads a CV. Add the same click-through for `/cv`.
2. **One front door.** Make «Empezar» go to one page that sorts people by situation («Aún no sé qué
   industria», «Tengo CV», «Tengo una entrevista», «Ya me presento»), absorbing `/empezar` and the
   diagnostic's role; link it from header, palette and phone menu under one name.
3. **Group the eight tools by stage** (Explorar: Diagnóstico, Calendario; Prepararte: Encaje, Revisar CV,
   Práctica con IA; Aplicar: Ofertas, Candidaturas, Mi semana) in every surface that lists them, from
   one shared structure in `site-data.ts`; delete or use `NAV_LINKS`.
4. **A naming table before any copy pass** using section 5; decide one name per concept including the
   eyebrow («Herramienta» vs «Herramientas»), «Alertas» vs «Avisos por email» and «Big Law» vs
   «derecho de negocios».
5. **Show what is ready.** Either hide the six empty prep guides (and point «Procesos de selección» at
   the industry «Proceso de selección» pages and the case exercise) or mark the hub as a roadmap;
   sort industries with guides first, with a visible «Pronto» on the three placeholders everywhere, not
   only in menus.
6. **Make alerts findable** where the intent arises: an «Avísame de ofertas nuevas» action on
   `/ofertas` and at the end of Encaje step 4, a palette entry, a footer link, and one name. Do not
   promise them in `/entrar` until `ALERTS_LIVE` is on.
7. **Add a next step to every tool and guide** (single link, sentence case): diagnostic → Encaje,
   Encaje → Ofertas or Candidaturas, case exercise → Práctica con IA, saved application → Mi semana,
   industry guide → Encaje or Calendario. Reuse the home's six stops as the model.
8. **Phone:** keep the bottom bar, but pick one place for tools (sheet or Menú, not both), give
   Ofertas or Encaje a slot, add descriptions or icons to the Menú, name tools in the palette
   placeholder, and move «Empezar» to the top of the Menú.
9. **Encaje page:** open with a three-step strip («Sube tu CV · Revisa · Mira las ofertas») with
   jump links, or collapse steps 2 and 3 once a profile exists, so the result is first.
10. **Fix F9** by opening on hover only, or on click only, not both (closing on a second click only
    after the pointer has left and returned), and F16 for the small card links.
11. **One sentence on what an account adds** («Guarda tu progreso en varios dispositivos y recibe avisos»)
    in the footer of every tool, linking to `/entrar`, plus the list of what stays in the browser.

## Appendix C. Evidence index

- Task screenshots: `T1-*`, `T1b-*`, `T2-*`, `T2b-*`, `T3-*`, `T4-*`, `T5-*` (step logs in Appendix A).
- Heuristic pass: `H-menu-industrias|herramientas|recursos-1280`, `H-menu-hover-then-click-1280`,
  `H-palette-1280|375`, `H-menu-phone-375`, `H-menu-phone-end-375`, `H-bottom-sheet-tools-375`,
  `H-footer-*`, `H-guide-section-*`, `H-guide-proceso-*`, `H-diagnostico-*`,
  `H-diagnostico-result-*`, `H-empezar-*`, `H-semana-*`, `H-calendario-*`, `H-recursos-*`,
  `H-preparacion-*`, `H-cv-y-carta-*`, `H-cv-*`, `H-practica-*`, `H-entrar-*`,
  `H-cuenta-signed-out-*`, `H-contribuir-*`, `H-legal-*`, `H-404-*`, `H-ofertas-empty-*`.
- Code read for evidence (not changed): `next.config.mjs`, `src/components/ui/{Header,BottomBar,site-data}.tsx`,
  `src/components/match/{Encaje.tsx,engine.ts}`, `src/app/(account)/cuenta/**`.

## Appendix A. Step logs

One row per screenshot. `Clicks` counts clicks (and file choices) so far; `Scroll` counts viewport heights scrolled to bring the next click target into view (reading scroll is not counted unless the step says so); `Page` is the length of the page just reached in viewport heights. Screenshots are in `docs/screenshots/ux-audit/<id>.png`.

### T1 Pick an industry and read its guide (Consultoría)

**1280 px**

| Shot         | Action and why                                                                    | URL after                               | Clicks | Scroll | Page |
| ------------ | --------------------------------------------------------------------------------- | --------------------------------------- | ------ | ------ | ---- |
| `T1-01-1280` | Arrive at /. First visit, no context.                                             | `/`                                     | 0      | 0      | 7    |
| `T1-02-1280` | Hero entry «Industrias». Closest match to 'pick an industry'.                     | `/industrias`                           | 1      | 0      | 5    |
| `T1-03-1280` | Card «Consultoría». First card with a full guide (badge '8 páginas con fuentes'). | `/industrias/consultoria`               | 2      | 1      | 3.7  |
| `T1-04-1280` | «Empieza por «Cómo funciona»». Primary button on the guide hub.                   | `/industrias/consultoria/como-funciona` | 3      | 1      | 4.1  |
| `T1-05-1280` | Bottom of the first guide page. Look for a next step after reading.               | `/industrias/consultoria/como-funciona` | 3      | 5      | 4.1  |

**375 px**

| Shot        | Action and why                                                                    | URL after                               | Clicks | Scroll | Page |
| ----------- | --------------------------------------------------------------------------------- | --------------------------------------- | ------ | ------ | ---- |
| `T1-01-375` | Arrive at /. First visit, no context.                                             | `/`                                     | 0      | 0      | 11.2 |
| `T1-02-375` | Hero entry «Industrias». Closest match to 'pick an industry'.                     | `/industrias`                           | 1      | 0      | 8.5  |
| `T1-03-375` | Card «Consultoría». First card with a full guide (badge '8 páginas con fuentes'). | `/industrias/consultoria`               | 2      | 1      | 4.8  |
| `T1-04-375` | «Empieza por «Cómo funciona»». Primary button on the guide hub.                   | `/industrias/consultoria/como-funciona` | 3      | 1      | 5.8  |
| `T1-05-375` | Bottom of the first guide page. Look for a next step after reading.               | `/industrias/consultoria/como-funciona` | 3      | 6      | 5.8  |

### T1b Variant: pick an industry whose guide is «En preparación» (Inteligencia artificial)

**1280 px**

| Shot          | Action and why                                                                                   | URL after                             | Clicks | Scroll | Page |
| ------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------- | ------ | ------ | ---- |
| `T1b-01-1280` | Arrive at /. First visit.                                                                        | `/`                                   | 0      | 0      | 7    |
| `T1b-02-1280` | Hero entry «Industrias». Same start.                                                             | `/industrias`                         | 1      | 0      | 5    |
| `T1b-03-1280` | Card «Inteligencia artificial» (En preparación). A student whose industry has no full guide yet. | `/industrias/inteligencia-artificial` | 2      | 2      | 2.1  |

**375 px**

| Shot         | Action and why                                                                                   | URL after                             | Clicks | Scroll | Page |
| ------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------- | ------ | ------ | ---- |
| `T1b-01-375` | Arrive at /. First visit.                                                                        | `/`                                   | 0      | 0      | 11.2 |
| `T1b-02-375` | Hero entry «Industrias». Same start.                                                             | `/industrias`                         | 1      | 0      | 8.5  |
| `T1b-03-375` | Card «Inteligencia artificial» (En preparación). A student whose industry has no full guide yet. | `/industrias/inteligencia-artificial` | 2      | 3      | 3.3  |

### T2 Check my CV against the offers (via home «Mi encaje»)

**1280 px**

| Shot         | Action and why                                                                                                   | URL after | Clicks | Scroll | Page |
| ------------ | ---------------------------------------------------------------------------------------------------------------- | --------- | ------ | ------ | ---- |
| `T2-01-1280` | Arrive at /. First visit.                                                                                        | `/`       | 0      | 0      | 7    |
| `T2-02-1280` | Hero entry «Mi encaje». Its sub-line says 'Tu CV frente a ofertas reales'.                                       | `/encaje` | 1      | 0      | 3.9  |
| `T2-03-1280` | Upload fictional CV (cv.txt) after arriving by link. Step 1 of Encaje; counted as one click on «Elegir archivo». | `/encaje` | 2      | 0      | 4.1  |
| `T2-04-1280` | Scroll to step 4 «Ofertas, ordenadas para ti» (error state). The 'CV against the offers' result.                 | `/encaje` | 2      | 2      | 4.1  |
| `T2-05-1280` | Reload the page, as the message says. «Recarga la página»: counted as one action.                                | `/encaje` | 3      | 2      | 5    |
| `T2-06-1280` | Upload the CV again after reload. Second attempt.                                                                | `/encaje` | 4      | 2      | 6.2  |
| `T2-07-1280` | Scroll to step 2 «Revisa tu perfil». See what was detected.                                                      | `/encaje` | 4      | 3      | 6.2  |
| `T2-08-1280` | Scroll to step 4 «Ofertas, ordenadas para ti». The 'CV against the offers' result.                               | `/encaje` | 4      | 6      | 6.2  |

**375 px**

| Shot        | Action and why                                                                                                   | URL after | Clicks | Scroll | Page |
| ----------- | ---------------------------------------------------------------------------------------------------------------- | --------- | ------ | ------ | ---- |
| `T2-01-375` | Arrive at /. First visit.                                                                                        | `/`       | 0      | 0      | 11.2 |
| `T2-02-375` | Hero entry «Mi encaje». Its sub-line says 'Tu CV frente a ofertas reales'.                                       | `/encaje` | 1      | 1      | 6    |
| `T2-03-375` | Upload fictional CV (cv.txt) after arriving by link. Step 1 of Encaje; counted as one click on «Elegir archivo». | `/encaje` | 2      | 1      | 6.2  |
| `T2-04-375` | Scroll to step 4 «Ofertas, ordenadas para ti» (error state). The 'CV against the offers' result.                 | `/encaje` | 2      | 5      | 6.2  |
| `T2-05-375` | Reload the page, as the message says. «Recarga la página»: counted as one action.                                | `/encaje` | 3      | 5      | 7.1  |
| `T2-06-375` | Upload the CV again after reload. Second attempt.                                                                | `/encaje` | 4      | 5      | 8.6  |
| `T2-07-375` | Scroll to step 2 «Revisa tu perfil». See what was detected.                                                      | `/encaje` | 4      | 6      | 8.6  |
| `T2-08-375` | Scroll to step 4 «Ofertas, ordenadas para ti». The 'CV against the offers' result.                               | `/encaje` | 4      | 10     | 8.6  |

### T2b Variant: a student who reads «CV» and opens «Revisar CV»

**1280 px**

| Shot          | Action and why                                                                                 | URL after | Clicks | Scroll | Page |
| ------------- | ---------------------------------------------------------------------------------------------- | --------- | ------ | ------ | ---- |
| `T2b-01-1280` | Arrive at /. First visit.                                                                      | `/`       | 0      | 0      | 7    |
| `T2b-02-1280` | Open «Herramientas» menu. Reach for tools.                                                     | `/`       | 1      | 0      | 7    |
| `T2b-03-1280` | «Revisar CV» in the menu. A student who reads 'CV' and stops.                                  | `/cv`     | 2      | 0      | 2.3  |
| `T2b-04-1280` | Upload the CV on /cv after arriving by link. Does the CV reader work after a soft navigation?. | `/cv`     | 3      | 0      | 2.4  |

**375 px**

| Shot         | Action and why                                                                                 | URL after | Clicks | Scroll | Page |
| ------------ | ---------------------------------------------------------------------------------------------- | --------- | ------ | ------ | ---- |
| `T2b-01-375` | Arrive at /. First visit.                                                                      | `/`       | 0      | 0      | 11.2 |
| `T2b-02-375` | Open «Menú». Reach for tools on a phone.                                                       | `/`       | 1      | 0      | 11.2 |
| `T2b-03-375` | «Revisar CV» in the menu. A student who reads 'CV' and stops.                                  | `/cv`     | 2      | 0      | 3.3  |
| `T2b-04-375` | Upload the CV on /cv after arriving by link. Does the CV reader work after a soft navigation?. | `/cv`     | 3      | 0      | 3.5  |

### T3 Prepare a case interview for next week

**1280 px**

| Shot         | Action and why                                                                              | URL after                               | Clicks | Scroll | Page |
| ------------ | ------------------------------------------------------------------------------------------- | --------------------------------------- | ------ | ------ | ---- |
| `T3-01-1280` | Arrive at /. First visit.                                                                   | `/`                                     | 0      | 0      | 7    |
| `T3-02-1280` | Hero entry «Procesos de selección». Closest to 'prepare an interview'.                      | `/preparacion`                          | 1      | 0      | 2.4  |
| `T3-03-1280` | Card «Entrevistas de caso». Obvious match for a case interview.                             | `/preparacion/entrevistas-de-caso`      | 2      | 0      | 2.8  |
| `T3-04-1280` | «Caso práctico» link on the empty guide. The only real content linked from the placeholder. | `/industrias/consultoria/caso-practico` | 3      | 1      | 2.8  |
| `T3-05-1280` | Open «Herramientas» menu. Look for a place to rehearse out loud.                            | `/industrias/consultoria/caso-practico` | 4      | 1      | 2.8  |
| `T3-06-1280` | «Práctica con IA» in the menu. Next step: rehearse the interview.                           | `/practica`                             | 5      | 1      | 3.8  |

**375 px**

| Shot        | Action and why                                                                              | URL after                               | Clicks | Scroll | Page |
| ----------- | ------------------------------------------------------------------------------------------- | --------------------------------------- | ------ | ------ | ---- |
| `T3-01-375` | Arrive at /. First visit.                                                                   | `/`                                     | 0      | 0      | 11.2 |
| `T3-02-375` | Hero entry «Procesos de selección». Closest to 'prepare an interview'.                      | `/preparacion`                          | 1      | 1      | 4.2  |
| `T3-03-375` | Card «Entrevistas de caso». Obvious match for a case interview.                             | `/preparacion/entrevistas-de-caso`      | 2      | 1      | 4    |
| `T3-04-375` | «Caso práctico» link on the empty guide. The only real content linked from the placeholder. | `/industrias/consultoria/caso-practico` | 3      | 2      | 4.2  |
| `T3-05-375` | Open «Menú». Look for a place to rehearse out loud.                                         | `/industrias/consultoria/caso-practico` | 4      | 2      | 4.2  |
| `T3-06-375` | «Práctica con IA» in the menu. Next step: rehearse the interview.                           | `/practica`                             | 5      | 2      | 6.1  |

### T4 Track an application I just sent

**1280 px**

| Shot         | Action and why                                                                                      | URL after       | Clicks | Scroll | Page |
| ------------ | --------------------------------------------------------------------------------------------------- | --------------- | ------ | ------ | ---- |
| `T4-01-1280` | Arrive at /. First visit.                                                                           | `/`             | 0      | 0      | 7    |
| `T4-02-1280` | Announcement «Nuevo: Tracker de candidaturas». Top bar names the thing I want.                      | `/candidaturas` | 1      | 0      | 1.9  |
| `T4-03-1280` | «Añadir la primera». Empty state action.                                                            | `/candidaturas` | 2      | 0      | 2.9  |
| `T4-04-1280` | Form filled (company, role, stage, sent date). Typing is not counted as clicks; four fields filled. | `/candidaturas` | 2      | 0      | 2.9  |
| `T4-05-1280` | «Guardar». Submit the card.                                                                         | `/candidaturas` | 3      | 1      | 2.1  |
| `T4-06-1280` | Reload /candidaturas. Is it still there? (local storage).                                           | `/candidaturas` | 3      | 1      | 2.1  |

**375 px**

| Shot        | Action and why                                                                                      | URL after       | Clicks | Scroll | Page |
| ----------- | --------------------------------------------------------------------------------------------------- | --------------- | ------ | ------ | ---- |
| `T4-01-375` | Arrive at /. First visit.                                                                           | `/`             | 0      | 0      | 11.2 |
| `T4-02-375` | Announcement «Nuevo: Tracker de candidaturas». Top bar names the thing I want.                      | `/candidaturas` | 1      | 0      | 2.7  |
| `T4-03-375` | «Añadir la primera». Empty state action.                                                            | `/candidaturas` | 2      | 0      | 3.9  |
| `T4-04-375` | Form filled (company, role, stage, sent date). Typing is not counted as clicks; four fields filled. | `/candidaturas` | 2      | 0      | 3.9  |
| `T4-05-375` | «Guardar». Submit the card.                                                                         | `/candidaturas` | 3      | 1      | 3.1  |
| `T4-06-375` | Reload /candidaturas. Is it still there? (local storage).                                           | `/candidaturas` | 3      | 1      | 3.1  |

### T5 Set an alert for new postings (stop at sign-in)

**1280 px**

| Shot         | Action and why                                                      | URL after            | Clicks | Scroll | Page |
| ------------ | ------------------------------------------------------------------- | -------------------- | ------ | ------ | ---- |
| `T5-01-1280` | Arrive at /. First visit.                                           | `/`                  | 0      | 0      | 7    |
| `T5-02-1280` | Header «Buscar». Try search for 'alertas'.                          | `/`                  | 1      | 0      | 7    |
| `T5-03-1280` | Palette query «alertas». What the palette says.                     | `/`                  | 1      | 0      | 7    |
| `T5-04-1280` | Open «Herramientas» menu. Expect alerts near the offers.            | `/`                  | 2      | 0      | 7    |
| `T5-05-1280` | «Ofertas» in the menu. Alerts about postings live next to postings. | `/ofertas`           | 3      | 0      | 2.9  |
| `T5-06-1280` | Bottom of /ofertas. Look for an alert option.                       | `/ofertas`           | 3      | 2      | 2.9  |
| `T5-07-1280` | Header «Registrarse». The text on /entrar mentions alerts.          | `/entrar?modo=crear` | 4      | 2      | 1.9  |

**375 px**

| Shot        | Action and why                                                      | URL after            | Clicks | Scroll | Page |
| ----------- | ------------------------------------------------------------------- | -------------------- | ------ | ------ | ---- |
| `T5-01-375` | Arrive at /. First visit.                                           | `/`                  | 0      | 0      | 11.2 |
| `T5-02-375` | Bottom bar «Buscar». Try search for 'alertas'.                      | `/`                  | 1      | 0      | 11.2 |
| `T5-03-375` | Palette query «alertas». What the palette says.                     | `/`                  | 1      | 0      | 11.2 |
| `T5-04-375` | Open «Menú». Expect alerts near the offers.                         | `/`                  | 2      | 0      | 11.2 |
| `T5-05-375` | «Ofertas» in the menu. Alerts about postings live next to postings. | `/ofertas`           | 3      | 0      | 4.1  |
| `T5-06-375` | Bottom of /ofertas. Look for an alert option.                       | `/ofertas`           | 3      | 4      | 4.1  |
| `T5-07-375` | Open «Menú». Next guess: make an account.                           | `/ofertas`           | 4      | 4      | 4.1  |
| `T5-08-375` | «Registrarse» in the menu. The text on /entrar mentions alerts.     | `/entrar?modo=crear` | 5      | 4      | 3.3  |
