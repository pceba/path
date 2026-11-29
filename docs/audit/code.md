# R3 Code health audit (wave 4)

Branch `claude/ws4-r3-code-health-09da60`. Scans were scripted over `src/`, `content/` (MDX imports),
`e2e/` and `emails/`: unimported files, exports referenced nowhere else, CSS module classes never read.

## P1: broken or risky

- **Flaky `e2e/consulting.spec.ts` "proceso lists" — fixed.** Root cause: `SourcesDisclosure` renders
  `<details>` closed on the server and opens it on desktop widths only after hydration. The test read
  `open` (still `null` before hydration), clicked the summary, and then hydration set `open = true`
  after or before the click, so the click sometimes closed the list again. Under load the race window
  grows. Fix in the test: branch on viewport (>= 640 px = 40rem) and assert `open` with a web-first
  `toHaveAttribute` on desktop (waits for hydration), click the summary on phones (nothing opens it
  there). No timeouts or retries added. `playwright.config.ts` unchanged.
- **`/ofertas` fetches the WASM engine at runtime** (not in First Load JS). `PostingsBrowser.tsx:132`
  dynamically imports `match/engine` when a saved profile exists and sort is "encaje". Only on that
  path, but it is the only route besides `/encaje` that downloads the ~835 kB gzip bundle. Not fixed
  (outside R3): decide in U-wave whether ranking should be an explicit user action.

## P2: dead code

| Item                                                                                                                                              | Action                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/nav/PrevNext.tsx` (replaced by `guide/PagerCards`), no importer                                                                   | deleted                                                                                                                                            |
| `nav.module.css`: `.prevNext .prev .next .pnLabel .pnTitle`                                                                                       | deleted                                                                                                                                            |
| `industrias.module.css`: `.hubHead .hubActions .kind .tocLink .kind .guide .articleHead`                                                          | deleted                                                                                                                                            |
| `src/components/nav/ResourceList.tsx`                                                                                                             | **kept**: used by `preparacion/[guia]/page.tsx:7`                                                                                                  |
| `GuideVisuals.tsx` (consulting) `RecruitingCalendar` + `CalendarEvent` type (and its CSS)                                                         | **not deleted, unsure**: no importer in `src`, `content` or `e2e`; looks like a visual waiting for dated content (calendar dates are null for now) |
| `src/app/(public)/legal/versions.ts` `LegalVersions` type                                                                                         | unused export, not mine (legal); report only                                                                                                       |
| Exports used only by tests: `slugify`, `parseNumber`, `sanitizeProfile`, `toDbIndustry`, `splitList`, `PROGRAMMES`, `sanitizeState`, `buildQuery` | fine (kept for unit tests)                                                                                                                         |
| Exports used only inside their file: `scoreAnswers`, `isValidDate`, `industryFact`, etc.                                                          | could drop `export`; cosmetic, left                                                                                                                |

Dynamic classes (`styles[v]` in Button, Callout, Tag, Typography, LogoWall, ToolsBento,
TrackerView `overdue`/`week`) were checked by hand and are live.

## P2: duplicated helpers (report only; proposed home)

| Duplicate                              | Where                                                                                                                                                                                                                       | Proposed home                                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Short es-ES date ("5 mar 2026")        | `ui/Sources.tsx:87` `formatDate`; `PostingsBrowser.tsx:30` `formatPosted` (Intl); `TrackerView.tsx:34` `dateFmt` (Intl)                                                                                                     | `src/lib/format/date.ts`                                                                            |
| Long es-ES date ("5 de marzo de 2026") | `lib/calendar/status.ts:31` `formatDate` (same name, different output)                                                                                                                                                      | same module, `formatDateLong`                                                                       |
| Month names                            | `Sources.tsx:84`, `consulting/GuideVisuals.tsx:77` (same short list), `calendar/status.ts:3`                                                                                                                                | `src/lib/format/date.ts`                                                                            |
| Local `YYYY-MM-DD`                     | `tracker/derive.ts:13` `localDate`; `calendar/status.ts:25` `todayIso` (identical body)                                                                                                                                     | `src/lib/format/date.ts`                                                                            |
| UTC `toISOString().slice(0, 10)`       | `calendar/ics.ts:11`, `tracker/insights.ts:98`, `tracker/validate.ts:20`, `practice/transcript.ts:14`                                                                                                                       | same module, `utcDate`                                                                              |
| localStorage get/set try/catch         | `library/saved.ts`, `onboarding/state.ts`, `tracker/store.ts`, `match/profile-store.ts`, `tracker/useLocalApplications.ts`, `byok/key-store.ts` (has a `safe()` helper), `ui/ThemeToggle.tsx`                               | `src/lib/storage.ts` exporting `safe()`, `readJson`, `writeJson` (key-store's `safe` is the model)  |
| Industry labels                        | `lib/postings/types.ts:34` `INDUSTRY_LABELS` (db slugs), `lib/alerts/industries.ts:10` (ui, db, label), `lib/quiz/questions.ts:8` (slug, label, offersSlug), `content/catalog.ts:153`, hardcoded in `marketing/Mockups.tsx` | one `lib/industries.ts` table (ui slug, db slug, label); catalog stays the source for titles. R4/U1 |
| Section slug lists                     | `content/catalog.ts:57` `SECTION_SLUGS` vs `lib/tracker/types.ts` `INDUSTRY_SLUGS`                                                                                                                                          | covered by the industries table above                                                               |

## Bundle: First Load JS per route

Source: `.next/diagnostics/route-bundle-stats.json` from `npm run build` (Turbopack prints no
First Load column); gzip computed per chunk with Node `zlib`. All routes share ~508 kB raw / 152 kB gz.

| Route                          | raw kB | gzip kB | >200 kB gz | WASM |
| ------------------------------ | -----: | ------: | :--------: | :--: |
| `/practica`                    |    544 |     166 |            |      |
| `/candidaturas`                |    537 |     162 |            |      |
| `/industrias/[slug]/[seccion]` |    536 |     161 |            |      |
| `/industrias/[slug]`           |    534 |     161 |            |      |
| `/ofertas`                     |    530 |     160 |            |      |
| `/dev/encaje`                  |    529 |     160 |            |      |
| `/encaje`                      |    529 |     160 |            |      |
| `/calendario`                  |    526 |     159 |            |      |
| `/diagnostico`                 |    526 |     159 |            |      |
| `/empezar`                     |    524 |     158 |            |      |
| `/industrias`                  |    525 |     158 |            |      |
| `/cuenta/alertas`              |    521 |     157 |            |      |
| `/cuenta`                      |    519 |     157 |            |      |
| `/`                            |    516 |     155 |            |      |
| `/recursos`                    |    513 |     155 |            |      |
| `/preparacion`                 |    512 |     154 |            |      |
| `/_not-found`                  |    508 |     152 |            |      |
| `/alertas/baja`                |    508 |     152 |            |      |
| `/contribuir`                  |    508 |     152 |            |      |
| `/cuenta/bienvenida`           |    508 |     152 |            |      |
| `/cuenta/encaje`               |    508 |     152 |            |      |
| `/dev/ui`                      |    508 |     152 |            |      |
| `/entrar`                      |    508 |     152 |            |      |
| `/legal/aviso-legal`           |    508 |     152 |            |      |
| `/legal/cookies`               |    508 |     152 |            |      |
| `/legal/privacidad`            |    508 |     152 |            |      |
| `/legal/terminos`              |    508 |     152 |            |      |
| `/preparacion/[guia]`          |    508 |     152 |            |      |

- **Over 200 kB gzip: none.** Heaviest is `/practica` at 166 kB gzip (544 kB raw).
- **WASM in First Load: none.** No route's first-load chunks contain `cw_wasm`; the engine
  (`1.9 MB` raw `.wasm`) is a lazy chunk behind `import("@/lib/wasm/cw_wasm")` in
  `match/engine.ts`. Routes that can trigger the download: `/encaje` (by design), `/dev/encaje`
  (dev only) and `/ofertas` (see P1). `/cuenta/alertas`, `/cuenta/encaje` and `/empezar` import
  components that reference engine types only; no fetch seen.
- Baseline 152 kB gz for an empty page is the shared Next/React/header/palette runtime: worth a
  look in U1 (is the command palette lazy-loaded?).
