# Handover adv1 EV: events listing, filters, .ics

Branch `claude/adv1-ev-events-20dadf`, not pushed, no PR.

**Shipped:** `/eventos` renders `content/eventos/eventos.yaml` (11 rows, validated in
`src/lib/events/events.ts`). Filters by industry, city and format are plain links (work without JS, unknown
values ignored). Groups: dated ahead, no dates published, already held (flips at Madrid midnight).
`/eventos/ics/<id>` gives an all-day `.ics` (404 without dates; link only on upcoming events). README in
`content/eventos/`.

**Sources (each read by hand 2026-12-01, one page per row):** hackudc.com · southsummit.io ·
forempleo.uc3m.es · community.cfainstitute.org/spain/society-events/research-challenge ·
ucm.es/foro-empleo-complutense-2026-ucmpleo26 · uam.es/.../empleo/foro-empleo and `/foro-juridico` ·
icab.es/es/formacion/cursos/Feria-del-Empleo-ICAB-2026/ · hackupc.com · bcg.com/press/17april2026-... ·
deloitte.com/es/es/careers/explore-your-fit/students/monitor-challenge.html

**Limits:** only HackUDC (26 to 28 Feb 2027) and South Summit (2 to 4 Jun 2027) have future dates. CFA and
Forempleo 2027 have none (CFA city and format null); BCG gives no city or format; Monitor Challenge's year
comes from its title. Not read (unreachable or 403), so not included: Cajamar UniversityHack, UB Derecho
forum, Interhack BCN.

**Requests:** add `/eventos` to `sitemap.ts`, `a11y.spec.ts`, `live.spec.ts` (now dynamic); `ReviewedBy`
shows «pendiente» as in `/calendario`; optionally export `esc`/`compact`/`nextDay` from
`src/lib/calendar/ics.ts` (copied locally).

**Ran:** vitest 451 passed, typecheck, eslint, prettier, build; `e2e/eventos.spec.ts` 8/8 on 5930 (desktop,
mobile-375, axe). Not run: `npm run verify`, visual baselines.
