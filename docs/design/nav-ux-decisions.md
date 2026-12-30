# Nav/UX decisions (Phase 1)

Input: Neon's product map, kept verbatim in `product-map-neon.md` (2026-12-01). Diagram:
`sitemap-skeleton.html` (open it in a browser). This file records what we take from it, what we
change, and what Pablo decided. It is the source for the Phase 1 implementation briefs.

## Adopted from Neon

- **Five blocks:** four pillars in the main menu (Industrias, Preparación, Oportunidades,
  Comunidad) plus a cross-cutting layer (home, Empezar, account, legal). No flat "Herramientas"
  drawer: each tool lives in the pillar where it solves a problem.
- **Header:** logo, the four pillars, `Buscar` (Ctrl+K), `Empezar`, `Entrar` or `Mi cuenta`.
  Submenus open on click or keyboard only (fixes audit F9), each item with a one-line description
  and no icon (decision 017).
- **Sitemap:** the tree in `product-map-neon.md` §2, every page created even if empty.
  `/semana` is removed; `/dev/ui` and `/dev/art` return 404 in production; `/cuenta/encaje` keeps
  its redirect and its dead folder is deleted.
- **Industry hub template:** the same four bands in all six industries (header with review
  date and sources, chapters in a fixed order, shared tools filtered with `?industria=`, the
  industry's own exercise). New chapters `subsectores` (absorbs consultoría's `estrategia`) and
  `perfiles`; `caso-practico` becomes `ejercicio`.
- **No duplicated content:** the base technique lives once in `/preparacion`; the industry's
  version lives in `/industrias/[industria]/proceso` and `/ejercicio`; both link to each other.
- **Encaje vs Revisar CV:** Encaje is in Oportunidades (your CV against industries and
  postings); Revisar CV is in Preparación under CV y carta (improve the writing).
- **"Siguiente paso" band** at the end of every content and tool page (Neon §4 table).
- **One nav source** (`site-data.ts`) feeds header, search, footer and later the phone menu.
- **Naming table:** Neon §6, one name per concept in menu, H1, button and URL.

## Changed from Neon

- **No "En preparación" badges.** Pablo: not in production yet, no coming-soon labels. An empty
  page shows its own outline (what will go there) as plain content. Revisit before any public
  launch.
- **Mobile bottom bar** (Neon §4) is parked with the rest of mobile. Keep the 375 px
  no-horizontal-scroll guard only.
- **Phase 0 is partly done:** F1 (CSP/WASM) shipped on 2026-12-01. Still open: F9, `/semana`,
  `/dev/*`, `study_year`, posting → Candidaturas with a session, signed-in header state.
- **Universidades:** list every Spanish university from an official registry (RUCT),
  alphabetical, no ranking or curated subset (rule: never name "target" universities).
- **Eventos:** only from organisers' official pages or feeds whose terms allow it; dates exactly
  as published, never inferred.

## Pablo's decisions (2026-12-01)

| Question               | Decision                                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| What `/empezar` does   | Neon's triage: one question, three or four exits to existing pages; replaces Mi semana.             |
| AI tool URLs           | Nest under their pillar: `/preparacion/cv/revisar`, `/preparacion/practica-ia`; 308 from old paths. |
| `study_year` («Curso») | Remove the field and the column (destructive migration approved; only test data today).             |
| Q&A age                | Read 16+, post and answer 18+.                                                                      |

## Defaults until Pablo says otherwise (Neon §9)

- 18+ gate for Práctica en pareja: the birth year already collected at sign-up plus an explicit
  18+ declaration; no ID documents.
- Legal industry name: **Big Law**, subtitle "grandes despachos de negocios" (the code already
  uses Big Law).
- Alerts: weekly digest by default, sent only when there are new matching postings (Resend free
  tier); the unsubscribe page copy changes from "diario".
- Encaje stays 100 % local; remove any copy promising account sync.
- Community moderation (Phase 4): decide when Phase 4 starts.

## Next

Phase 1 implementation briefs: nav source and header, the full route skeleton with redirects,
Empezar triage, "Siguiente paso" band, industry hub template. Phase 0 leftovers go in the same
batch where files do not overlap.

## Pablo's answers to the Phase 1 handovers (2026-12-01)

- Outline heading on empty pages: «Qué cubre esta página». Yes.
- Chapter 5 name: keep «Empresas en España» (Spain first, and concrete). Orchestrator's call.
- Weekly alerts on Mondays: yes.
- Keep «Los envíos aún están en pruebas» on `/alertas` until alerts are live: yes.
- Visual baselines: not regenerated yet; Pablo will change visual details first.

## Home visual pass 1 (2026-12-01)

- Industries are not a fixed six any more: **Emprendimiento** joins (hub and menus now; Encaje and
  Diagnóstico engine rules in a later batch). Nothing in copy, art or tests depends on the count.
- Hero: the four entry rows go; a layered paper relief in perspective (maquette board option B,
  more detailed) titled «Recorre tu camino con Path»: a route to the offer summit and a second
  route across the saddle to another industry.
- Dashed backdrop lines run the whole home, slightly wider dash spacing, still crossing.
- Firm wall: more firms, no repeats within a row, every industry represented; smaller gap to the
  route section. Route section has five steps: Encuentra tu industria, Prepárate para los
  procesos, Eventos y networking, Aplica y sigue tus candidaturas, Recibe tu oferta.
- Tools section stays; its screenshots are regenerated after the batch.
- Briefs: `docs/briefs/home_visual_1.md`.
- Home industries block (2026-12-01): folded map (concept J v2, "Mapa plegado"), one fold per industry, main green only. Sage leaves the home hero relief and this block; the rest of the site keeps it for now. Brief: `docs/briefs/home_industries.md`.
- The home was redesigned on 2026-12-30: `docs/decisions.md` 016 replaces the hero, backdrop, route,
  industries and tools points above. The firm wall stays.
