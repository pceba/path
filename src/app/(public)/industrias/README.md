# src/app/(public)/industrias

**Owner:** the industry hub stream (nav Phase 1, session H). Earlier: WS-A Design system + shell
(M1), restyled by Phase 3 P2.

- `page.tsx`: the map and comparison of the industries (wide layout): the same photo cards as
  the home (`IndustryCard` plus `INDUSTRY_NOTES`), one "Comparar" button per card, the comparison.
  No status labels: every industry has the same hub and ten chapters.
- `[slug]/page.tsx`: the hub template, identical for every industry, four bands in this order:
  header (name, one line, chapters, sources and review dates from `meta.ts`), "La guía, en orden"
  (seven numbered chapters plus the Recursos and Personas annexes), the shared tools filtered with
  `?industria=` (`src/components/industries/hub`), and the industry's own exercise.
- `<industry>/[seccion]/page.tsx` (sharing `_lib/chapter-page.tsx`): a chapter: hero, section rail,
  article at reading measure (`--measure`), "En esta página" rail, sources, pager. Splitting routes
  per industry with explicit static MDX imports keeps industry-specific CSS and client JS isolated
  to each industry's manifest. The ten slugs are `SECTION_SLUGS` in `content/catalog.ts`. Old slugs
  (`estrategia`, `caso-practico`) 308 to their new chapter via `permanentRedirect`, listed in
  `LEGACY_SECTIONS`.
- A chapter with nothing citable is an MDX outline (what it will cover, no facts) with no sources
  and no review stamp; an industry with only outlines has a `meta.ts` with `null` dates and no
  sources.
- Styles for the guide pages live in `src/components/guide/guide.module.css`; the map has
  `hub.module.css`.

Only the owning stream edits this folder. Anything else is a request in the PR description. See `docs/ownership.md`.
