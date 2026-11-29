# UI review v6 (wave 5b, I4)

Captures: `docs/screenshots/v6/` (188 full-page JPEGs from `node e2e/capture-v5.mjs`, 375/1280 ×
light/dark, plus `state-*` and `metrics.json`). `/ofertas` and `/encaje` come from the **fixture
server** (fictional postings: "Consultora Ficticia" etc.), so those firms are expected, not a leak.
Review: automated metrics (mine, complete) + a Haiku visual pass (**partial**: 9 v6 images, 4 v5
comparisons; raw notes in the shared notes folder `i4-haiku-review.md`). Its claims were
cross-checked against `metrics.json`; two were wrong and are dropped (see "Rejected").

## Automated (all 188 captures)

- No horizontal overflow at 375 on any route (R1 P1-1, `/encaje` 443 px, is fixed).
- No console errors except the expected 404s (`/industrias/consultoria/sueldos` does not exist;
  the capture script lists it by mistake).
- Contrast scan: only the known false positive (visually hidden `progressText`).
- h1 sizes at 1280: 96 px `/`, `/industrias`; 68 px `/preparacion`, `/recursos`, `/ofertas`;
  46 px the tool pages. `/practica` moved from 96 to 46 px (fixed).

## P1

None confirmed.

## P2

1. **Three h1 scales remain** (96 / 68 / 46) with the same kind of page using different ones
   (`/ofertas` 68 vs `/candidaturas` 46; `/recursos` 68). Fix: pick one page-title token per page
   type. Owner: `src/components/ui/` header + each route's module.
2. **`/encaje` file input is still the browser default** ("Choose File / No file chosen", both
   themes; English, breaks the Spanish-UI rule). Fix: styled label + visually hidden input with
   Spanish text. Owner: `src/components/match/encaje.module.css:18`, `Encaje.tsx`.
3. **Announcement bar on every page** ("NUEVO · TRACKER…") pushes the h1 down; in dark it is the
   same near-black as the page. Owner: `src/components/ui/` announcement.
4. **`/practica` mixes surfaces** (callouts with a left bar vs a bordered panel; provider and
   practice type are two different "choose one" patterns). Owner: `src/components/practice/`.
5. **`/calendario` is a long list of near-identical cards** (11-14), each still with two links.
   Owner: `src/components/calendar/`.

## P3

- `/ofertas` 1280: an orphan fourth card in a 3-column grid (fixture has few rows; may be
  data-dependent). `src/components/postings/`.
- `/encaje` dark: "Sin coincidencias claras" repeated on every card when nothing matches;
  collapse into one line. `src/components/match/`.
- Home sample-data tags are small (11-12 px, uncertain). `src/components/marketing/`.

## R1 comparison

Fixed: `/encaje` overflow; `/ofertas` filters collapsed behind "Filtros" at 375; `/calendario`
per-card "Añadir al calendario" and "Fechas aún no publicadas" lines removed; `/practica` h1.
Still present: h1 scale variance, file input, announcement bar, `/practica` surfaces.
Regressed: nothing found.

## Rejected from the Haiku pass

- "Fictitious postings in production": fixture server, by design.
- "`/practica` h1 still hero-sized": `metrics.json` says 46 px (v5: 96 px).
- Tab bar mid-page: artifact of full-page capture of a fixed element.

## Not covered

Industry subpages and the `state-*` captures were checked only by metrics, not by eye;
`/cuenta/*` behind login; hover/drag states.
