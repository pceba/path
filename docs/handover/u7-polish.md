# Handover: U7 page-by-page polish (wave 5)

Branch `claude/ws5-u7-polish-34006c` (from `main` f674460). Brief `docs/briefs/w5_u3_u5_u8.md` (U7).

- **Guides**: `SourcesDisclosure` is now a drawer: native modal `<dialog>`, side panel from 40 rem, bottom sheet below, opened by a "Ver las N fuentes" button or by clicking a `[n]` citation (marks the entry with `data-hit`). Entries stay in the HTML; with scripting off the list shows inline (`@media (scripting: none)`). `Callout` gets a tone icon and `variant="inline"`; `mdx.tsx` maps markdown `>` to `PullQuote` (also usable as `<PullQuote by="…">`). No content edited.
- **/ofertas**: density toggle (`Segmented`, "Cómodo"/"Compacto", `path.ofertas.density.v1`, try/catch); compact mode is one dense row per posting. The whole `FilterBar` is hidden when there are no rows, no filter and no search (R1 P1-4).
- **/candidaturas**: kanban entry is a `Card` (`posting` variant) inside the draggable `<li>`; "Vencido"/"Esta semana" are `Tag`s (danger/warning) plus a 1 px outline on the item; column counts are pills.
- **/calendario**: the "no dates" message is said once (the compact `EmptyState`); undated programmes are a compact list (name, kind chip, status note, "Añadir a candidaturas", "Web oficial"); "Añadir al calendario" only renders for dated rows; one "comprobadas el …" line. Dates are still never inferred.
- **Account hub**: every dashboard block is a `Card`; new `OnboardingCard` shows a `Progress` ring from `path.onboarding.v1` + local profile/tracker (+ remote application count).
- **U1 leftovers**: `compare` mobile cards, consulting `resources` items, hub cards are `Card`; consulting firms filters are `FilterGroup` + `Chip`. Not migrated: firms phone rows (disclosure rows, not cards), `PagerCards` (link cards, guide-specific).
- **Tests**: `ofertas.spec` filter tests start from `/ofertas?nivel=intern` (panel is hidden otherwise) and a new test asserts the empty page; `guide.spec` drawer tests; `calendario.spec` asserts the single notice. Unit: `postings/PostingsBrowser.test.tsx`, `ui/mdx.test.tsx`. Density with real rows is covered by SSR tests only (CI has no postings table).
- **Outside the owned list**: `e2e/consulting.spec.ts` (sources are a drawer; firm filters are chips).
- **Requests**: when U6 changes `Dialog`/`Sheet`, `SourcesDisclosure` could reuse them (it keeps its own `<dialog>` because it needs a side panel on desktop). U5/U3: none.
