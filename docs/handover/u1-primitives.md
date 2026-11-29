# Handover: U1 primitives (wave 5)

Branch `claude/ws5-u1-primitives-fe0316` (from `main` 2bfbdf4). Brief `docs/briefs/w5_u1_primitives.md`.

- **Primitives** (`src/components/ui/`, README has one line each): `PageHeader` (hero 96 / page 68 / tool 46 px, one top padding), `Chip`, `FilterBar`/`FilterGroup`/`SearchField`/`SortSelect`, `useFilterParams`, `Tag` (tones, `mono`/`solid`), `Card` variants, `EmptyState`, `Skeleton`, `StatBar`, `Progress`, `Segmented`, `Kbd`, `Tooltip`, `Sheet`, file input style + `min-width: 0` (fixes `/encaje` overflow). New tokens: `--text-h1-hero|page|tool`, `--page-top`.
- **Gallery** `/dev/ui`: every primitive, light + dark (`.inverse`) samples, 375 px frame. Specs: `e2e/ui-primitives.spec.ts`, `e2e/helpers.ts` (`openFilters`), `ui/primitives.test.tsx`.
- **Migrated**: headers on every route (G1; `GuideHero` unboxed); filters on `/ofertas`, `/recursos`, `/preparacion`, `/calendario`, `/candidaturas`, `/industrias` (G2); empty states/skeleton on the same pages (G3); cards on `/ofertas`, `/recursos`, `/preparacion`, `/encaje`, header badge + practice tag use `Tag`, `compare` chips use `Chip` (G4, partial).
- **Not migrated**: chips in `industries/consulting/firms` (checkbox labels); cards in `compare`, `firms`, tracker kanban, `account-ui`, marketing (`industry-card`, `bento`, `showcase`), consulting `resources`; announcement tag; `/calendario` repeated "Fechas aún no publicadas" (content owner).
- `FilterBar` collapses with a **container query** (so the 375 px frame works). At 375 px chips sit behind "Filtros": specs call `openFilters(page)` first.
- URL filters use `history.replaceState` (Next syncs `useSearchParams`), not `router.replace`: instant, no round trip. Needs `<Suspense>` with the unfiltered view as fallback (`PrepLibrary`, `CalendarView`) to keep the guides in static HTML.
- `/dev/ui` ships in the production build, so its spec runs on `BASE_URL`. `frame-ancestors 'none'` blocks iframes: the 375 px frame is a narrow container.
- Visual changes: active chip is ink (was cobalt on `/ofertas`); `/practica` is tool size; guides lose the boxed hero.
- Outside the owned list: `e2e/{ofertas,library,preparacion-library,calendario}.spec.ts`, `src/app/dev/encaje/page.tsx`, `error.tsx`, `not-found.tsx`, `tokens.css`.
